// adapt this to your database schema
import { db } from "../../helpers/db";
import { sql } from "kysely";
import { schema } from "./login_with_password_POST.schema";
import { compare } from "bcryptjs";
import { randomBytes } from "crypto";
import {
  setServerSession,
  SessionExpirationSeconds,
   10	} from "../../helpers/getSetServerSession";
   11	import { User } from "../../helpers/User";
   12	import superjson from "superjson";
   13	
   14	// Configuration constants
   15	const RATE_LIMIT_CONFIG = {
   16	  maxFailedAttempts: 5,
   17	  lockoutWindowMinutes: 15,
   18	  lockoutDurationMinutes: 15,
   19	  cleanupProbability: 0.1,
   20	} as const;
   21	
   22	// Helper function to safely convert union type to Date
   23	function safeToDate(
   24	  value: string | number | bigint | Date | null | undefined
   25	): Date | null {
   26	  if (value === null || value === undefined) {
   27	    return null;
   28	  }
   29	
   30	  if (value instanceof Date) {
   31	    return value;
   32	  }
   33	
   34	  if (typeof value === "bigint") {
   35	    // Convert bigint to number (assuming it's a timestamp in milliseconds)
   36	    return new Date(Number(value));
   37	  }
   38	
   39	  return new Date(value);
   40	}
   41	
   42	export async function handle(request: Request) {
   43	  try {
   44	    const json = superjson.parse(await request.text());
   45	    const { email, password } = schema.parse(json);
   46	
   47	    // Normalize email to lowercase for consistent handling
   48	    const normalizedEmail = email.toLowerCase();
   49	    const now = new Date();
   50	    const windowStart = new Date(
   51	      now.getTime() - RATE_LIMIT_CONFIG.lockoutWindowMinutes * 60 * 1000
   52	    );
   53	
   54	    // Start transaction for atomic rate limiting and session creation
   55	    const result = await db.transaction().execute(async (trx) => {
   56	      // Use PostgreSQL advisory lock to serialize access per email
   57	      // This prevents concurrent processing of the same email address
   58	      // The lock is automatically released when the transaction ends
   59	      await sql`SELECT pg_advisory_xact_lock(hashtextextended(${normalizedEmail},0))`.execute(
   60	        trx
   61	      );
   62	
   63	      // Get rate limiting info efficiently - use COUNT and MAX instead of SELECT *
   64	      const rateLimitQuery = await trx
   65	        .selectFrom("loginAttempts")
   66	        .select([
   67	          trx.fn.countAll<number>().as("failedCount"),
   68	          trx.fn.max(trx.dynamic.ref("attemptedAt")).as("lastFailedAt"),
   69	        ])
   70	        .where("email", "=", normalizedEmail)
   71	        .where("success", "=", false)
   72	        .where("attemptedAt", ">=", windowStart)
   73	        .where("attemptedAt", "is not", null) // Ensure null safety
   74	        .executeTakeFirst();
   75	
   76	      const { failedCount = 0, lastFailedAt = null } = rateLimitQuery || {};
   77	      const safeLastFailedAt = safeToDate(lastFailedAt);
   78	
   79	      // Check if user is locked out
   80	      if (
   81	        rateLimitQuery &&
   82	        failedCount >= RATE_LIMIT_CONFIG.maxFailedAttempts &&
   83	        safeLastFailedAt
   84	      ) {
   85	        const lockoutEnd = new Date(
   86	          safeLastFailedAt.getTime() +
   87	            RATE_LIMIT_CONFIG.lockoutDurationMinutes * 60 * 1000
   88	        );
   89	
   90	        if (now < lockoutEnd) {
   91	          const remainingMinutes = Math.ceil(
   92	            (lockoutEnd.getTime() - now.getTime()) / (60 * 1000)
   93	          );
   94	          // DO NOT log blocked attempts to prevent extending lockout indefinitely
   95	          return {
   96	            type: "rate_limited" as const,
   97	            remainingMinutes,
   98	          };
   99	        }
  100	      }
  101	
  102	      // Find user by email (normalized)
  103	      const userResults = await trx
  104	        .selectFrom("users")
  105	        .innerJoin("userPasswords", "users.id", "userPasswords.userId")
  106	        .select([
  107	          "users.id",
  108	          "users.email",
  109	          "users.displayName",
  110	          "users.avatarUrl",
  111	          "users.role",
  112	          "userPasswords.passwordHash",
  113	        ])
  114	        .where(sql`LOWER(users.email)`, "=", normalizedEmail)
  115	        .limit(1)
  116	        .execute();
  117	
  118	      if (userResults.length === 0) {
  119	        // Log failed attempt for non-existent user
  120	        await trx
  121	          .insertInto("loginAttempts")
  122	          .values({
  123	            email: normalizedEmail,
  124	            attemptedAt: now,
  125	            success: false,
  126	          })
  127	          .execute();
  128	
  129	        return {
  130	          type: "auth_failed" as const,
  131	        };
  132	      }
  133	
  134	      const user = userResults[0];
  135	
  136	      // Verify password
  137	      const passwordValid = await compare(password, user.passwordHash);
  138	      if (!passwordValid) {
  139	        // Log failed attempt for invalid password
  140	        await trx
  141	          .insertInto("loginAttempts")
  142	          .values({
  143	            email: normalizedEmail,
  144	            attemptedAt: now,
  145	            success: false,
  146	          })
  147	          .execute();
  148	
  149	        return {
  150	          type: "auth_failed" as const,
  151	        };
  152	      }
  153	
  154	      // Password is valid - log successful attempt
  155	      await trx
  156	        .insertInto("loginAttempts")
  157	        .values({
  158	          email: normalizedEmail,
  159	          attemptedAt: now,
  160	          success: true,
  161	        })
  162	        .execute();
  163	
  164	      // Create session inside the same transaction to ensure atomicity
  165	      const sessionId = randomBytes(32).toString("hex");
  166	      const expiresAt = new Date(
  167	        now.getTime() + SessionExpirationSeconds * 1000
  168	      );
  169	
  170	      await trx
  171	        .insertInto("sessions")
  172	        .values({
  173	          id: sessionId,
  174	          userId: user.id,
  175	          createdAt: now,
  176	          lastAccessed: now,
  177	          expiresAt: expiresAt,
  178	        })
  179	        .execute();
  180	
  181	      // Reset failed attempts counter by deleting previous failed attempts
  182	      // This preserves audit trail of successful logins
  183	      await trx
  184	        .deleteFrom("loginAttempts")
  185	        .where("email", "=", normalizedEmail)
  186	        .where("success", "=", false)
  187	        .execute();
  188	
  189	      return {
  190	        type: "success" as const,
  191	        user,
  192	        sessionId,
  193	        sessionCreatedAt: now,
  194	      };
  195	    });
  196	
  197	    // Clean up old login attempts periodically
  198	    // Run cleanup outside transaction to prevent extending transaction time and potential deadlocks
  199	    if (Math.random() < RATE_LIMIT_CONFIG.cleanupProbability) {
  200	      const cleanupBefore = new Date(
  201	        now.getTime() - RATE_LIMIT_CONFIG.lockoutWindowMinutes * 60 * 1000
  202	      );
  203	      try {
  204	        const deleteResult = await db
  205	          .deleteFrom("loginAttempts")
  206	          .where("attemptedAt", "<", cleanupBefore)
  207	          .where("attemptedAt", "is not", null)
  208	          .executeTakeFirst();
  209	      } catch {
  210	        // Don't fail the login if cleanup fails
  211	      }
  212	    }
  213	
  214	    // Handle different transaction results
  215	    if (result.type === "rate_limited") {
  216	      return new Response(
  217	        superjson.stringify({
  218	          message: `Too many failed login attempts. Account locked for ${result.remainingMinutes} more minutes.`,
  219	        }),
  220	        {
  221	          status: 429,
  222	          headers: {
  223	            "Content-Type": "application/json",
  224	          },
  225	        }
  226	      );
  227	    }
  228	
  229	    if (result.type === "auth_failed") {
  230	      return new Response(
  231	        superjson.stringify({ message: "Invalid email or password" }),
  232	        {
  233	          status: 401,
  234	          headers: {
  235	            "Content-Type": "application/json",
  236	          },
  237	        }
  238	      );
  239	    }
  240	
  241	    // Success case - session was already created in transaction
  242	    const user = result.user;
  243	
  244	    // Create response with user data (excluding sensitive information)
  245	    const userData: User = {
  246	      id: user.id,
  247	      email: user.email,
  248	      avatarUrl: user.avatarUrl,
  249	      displayName: user.displayName,
  250	      role: user.role,
  251	    };
  252	
  253	    const response = new Response(
  254	      superjson.stringify({
  255	        user: userData,
  256	      }),
  257	      {
  258	        headers: {
  259	          "Content-Type": "application/json",
  260	        },
  261	      }
  262	    );
  263	
  264	    // Set session cookie
  265	    await setServerSession(response, {
  266	      id: result.sessionId,
  267	      createdAt: result.sessionCreatedAt.getTime(),
  268	      lastAccessed: result.sessionCreatedAt.getTime(),
  269	    });
  270	
  271	    return response;
  272	  } catch (error) {
  273	    return new Response(
  274	      superjson.stringify({ message: "Authentication failed" }),
  275	      {
  276	        status: 400,
  277	        headers: {
  278	          "Content-Type": "application/json",
  279	        },
  280	      }
  281	    );
  282	  }
  283	}
  284