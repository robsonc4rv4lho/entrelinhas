// adapt this to the database schema and helpers if necessary
import { db } from "../../helpers/db";
import { schema } from "./register_with_password_POST.schema";
import { randomBytes } from "crypto";
import {
  setServerSession,
  SessionExpirationSeconds,
} from "../../helpers/getSetServerSession";
import { generatePasswordHash } from "../../helpers/generatePasswordHash";
   10	import superjson from "superjson";
   11	
   12	export async function handle(request: Request) {
   13	  try {
   14	    const json = superjson.parse(await request.text());
   15	    const { email: rawEmail, password, displayName } = schema.parse(json);
   16	    // One account per address: emails are stored and compared in lowercase.
   17	    const email = rawEmail.trim().toLowerCase();
   18	
   19	    // Check if email already exists
   20	    const existingUser = await db
   21	      .selectFrom("users")
   22	      .select("id")
   23	      .where((eb) => eb.fn("lower", [eb.ref("email")]), "=", email)
   24	      .limit(1)
   25	      .execute();
   26	
   27	    if (existingUser.length > 0) {
   28	      return new Response(
   29	        superjson.stringify({ message: "email already in use" }),
   30	        {
   31	          status: 409,
   32	          headers: {
   33	            "Content-Type": "application/json",
   34	          },
   35	        }
   36	      );
   37	    }
   38	
   39	    const passwordHash = await generatePasswordHash(password);
   40	
   41	    // Create new user
   42	    const newUser = await db.transaction().execute(async (trx) => {
   43	      // Insert the user
   44	      const [user] = await trx
   45	        .insertInto("users")
   46	        .values({
   47	          email,
   48	          displayName,
   49	          role: "user", // Default role
   50	        })
   51	        .returning(["id", "email", "displayName", "createdAt"])
   52	        .execute();
   53	
   54	      // Store the password hash in another table
   55	      await trx
   56	        .insertInto("userPasswords")
   57	        .values({
   58	          userId: user.id,
   59	          passwordHash,
   60	        })
   61	        .execute();
   62	
   63	      return user;
   64	    });
   65	
   66	    // Create a new session
   67	    const sessionId = randomBytes(32).toString("hex");
   68	    const now = new Date();
   69	    const expiresAt = new Date(now.getTime() + SessionExpirationSeconds * 1000);
   70	
   71	    await db
   72	      .insertInto("sessions")
   73	      .values({
   74	        id: sessionId,
   75	        userId: newUser.id,
   76	        createdAt: now,
   77	        lastAccessed: now,
   78	        expiresAt,
   79	      })
   80	      .execute();
   81	
   82	    // Create response with user data
   83	    const response = new Response(
   84	      superjson.stringify({
   85	        user: {
   86	          ...newUser,
   87	          role: "user" as const,
   88	        },
   89	      }),
   90	      {
   91	        headers: {
   92	          "Content-Type": "application/json",
   93	        },
   94	      }
   95	    );
   96	
   97	    // Set session cookie
   98	    await setServerSession(response, {
   99	      id: sessionId,
  100	      createdAt: now.getTime(),
  101	      lastAccessed: now.getTime(),
  102	    });
  103	
  104	    return response;
  105	  } catch (error: unknown) {
  106	    console.error("Registration error:", error);
  107	    const errorMessage =
  108	      error instanceof Error ? error.message : "Registration failed";
  109	    return new Response(
  110	      superjson.stringify({ message: errorMessage }),
  111	      {
  112	        status: 400,
  113	        headers: {
  114	          "Content-Type": "application/json",
  115	        },
  116	      }
  117	    );
  118	  }
  119	}
  120