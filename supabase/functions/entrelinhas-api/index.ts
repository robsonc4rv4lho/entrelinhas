import { createClient } from "npm:@supabase/supabase-js@2.57.4";
import bcrypt from "npm:bcryptjs@3.0.3";
import superjson from "npm:superjson@2.2.2";

const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
const db = createClient(supabaseUrl, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});
const authClient = createClient(supabaseUrl, anonKey, {
  auth: { autoRefreshToken: false, persistSession: false, flowType: "implicit" },
});

const allowedOrigins = new Set([
  "https://localhost",
  "http://localhost",
  "capacitor://localhost",
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "https://robsonc4rv4lho.github.io",
]);

function headersFor(request: Request): Headers {
  const headers = new Headers({
    "Content-Type": "application/json",
    "Cache-Control": "no-store",
    "Access-Control-Allow-Credentials": "true",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Vary": "Origin",
  });
  const origin = request.headers.get("origin");
  if (origin && allowedOrigins.has(origin)) headers.set("Access-Control-Allow-Origin", origin);
  return headers;
}

function json(request: Request, body: unknown, status = 200, cookie?: string): Response {
  const headers = headersFor(request);
  if (cookie) headers.append("Set-Cookie", cookie);
  return new Response(superjson.stringify(body), { status, headers });
}

async function currentUser(request: Request): Promise<{ user: any; authUser: any } | null> {
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return null;
  const { data: authData, error: authError } = await db.auth.getUser(token);
  if (authError || !authData.user) return null;
  const { data: user } = await db.from("users")
    .select("id,email,display_name,avatar_url,role,auth_user_id")
    .eq("auth_user_id", authData.user.id)
    .maybeSingle();
  return user ? { user, authUser: authData.user } : null;
}

function userDto(user: any) {
  return {
    id: Number(user.id),
    email: user.email,
    displayName: user.display_name,
    avatarUrl: user.avatar_url ?? null,
    role: user.role,
  };
}

function authSessionDto(session: any) {
  return {
    access_token: session.access_token,
    refresh_token: session.refresh_token,
    expires_at: session.expires_at,
  };
}

async function signInResponse(request: Request, user: any, password: string): Promise<Response> {
  const { data, error } = await authClient.auth.signInWithPassword({
    email: user.email,
    password,
  });
  if (error || !data.session) {
    return json(request, { message: "Não foi possível concluir a autenticação. Tente novamente." }, 401);
  }
  return json(request, { user: userDto(user), ...authSessionDto(data.session) });
}

async function login(request: Request): Promise<Response> {
  const body = superjson.parse(await request.text()) as { email?: string; password?: string };
  const email = String(body.email ?? "").trim().toLowerCase();
  const password = String(body.password ?? "");
  if (!email || !password) return json(request, { message: "Informe seu e-mail e sua senha." }, 400);

  const since = new Date(Date.now() - 15 * 60 * 1000).toISOString();
  const { count } = await db.from("login_attempts")
    .select("id", { count: "exact", head: true })
    .eq("email", email).eq("success", false).gte("attempted_at", since);
  if ((count ?? 0) >= 5) {
    return json(request, { message: "Muitas tentativas. Aguarde 15 minutos e tente novamente." }, 429);
  }

  const { data: user } = await db.from("users")
    .select("id,email,display_name,avatar_url,role,auth_user_id")
    .ilike("email", email).maybeSingle();
  const { data: passwordRow } = user
    ? await db.from("user_passwords").select("password_hash").eq("user_id", user.id).maybeSingle()
    : { data: null };
  const valid = !!(user && passwordRow?.password_hash && await bcrypt.compare(password, passwordRow.password_hash));

  await db.from("login_attempts").insert({ email, success: valid, attempted_at: new Date().toISOString() });
  if (!valid || !user) return json(request, { message: "E-mail ou senha inválidos." }, 401);

  if (!user.auth_user_id) {
    const { data: created, error: createError } = await db.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });
    if (createError || !created.user) {
      console.error("Auth migration could not create account", createError?.message);
      return json(request, { message: "Não foi possível migrar esta conta automaticamente. Entre em contato com o suporte." }, 409);
    }
    const { error: linkError } = await db.from("users")
      .update({ auth_user_id: created.user.id })
      .eq("id", user.id);
    if (linkError) {
      await db.auth.admin.deleteUser(created.user.id);
      console.error("Auth migration could not link account", linkError.message);
      return json(request, { message: "Não foi possível concluir a migração da conta. Seus registros foram preservados." }, 500);
    }
    user.auth_user_id = created.user.id;
  } else {
    // The legacy bcrypt hash remains authoritative during migration. Keep Supabase Auth
    // synchronized with it so accounts linked by an earlier attempt still accept the old password.
    const { error: syncError } = await db.auth.admin.updateUserById(user.auth_user_id, { password });
    if (syncError) {
      console.error("Auth password synchronization failed", syncError.message);
      return json(request, { message: "Não foi possível concluir a autenticação. Tente novamente." }, 500);
    }
  }

  await db.from("login_attempts").delete().eq("email", email).eq("success", false);
  return await signInResponse(request, user, password);
}

async function register(request: Request): Promise<Response> {
  const body = superjson.parse(await request.text()) as { email?: string; password?: string; displayName?: string };
  const email = String(body.email ?? "").trim().toLowerCase();
  const password = String(body.password ?? "");
  const displayName = String(body.displayName ?? "").trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 8 || !displayName) {
    return json(request, { message: "Informe nome, e-mail válido e senha com pelo menos 8 caracteres." }, 400);
  }
  const { data: existing } = await db.from("users").select("id").ilike("email", email).maybeSingle();
  if (existing) return json(request, { message: "Este e-mail já possui uma conta." }, 409);

  const { data: authData, error: authError } = await db.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (authError || !authData.user) {
    return json(request, { message: "Não foi possível criar a conta de autenticação." }, 400);
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const { data: user, error } = await db.from("users")
    .insert({ email, display_name: displayName, role: "user", auth_user_id: authData.user.id })
    .select("id,email,display_name,avatar_url,role,auth_user_id").single();
  if (error || !user) {
    await db.auth.admin.deleteUser(authData.user.id);
    return json(request, { message: "Não foi possível criar sua conta." }, 400);
  }

  const { error: passwordError } = await db.from("user_passwords")
    .insert({ user_id: user.id, password_hash: passwordHash });
  if (passwordError) {
    await db.from("users").delete().eq("id", user.id);
    await db.auth.admin.deleteUser(authData.user.id);
    return json(request, { message: "Não foi possível proteger a senha da conta." }, 500);
  }
  await db.from("wellbeing_preferences").insert({ user_id: user.id }).select();
  return await signInResponse(request, user, password);
}

// Recovery uses Supabase Auth email links; the legacy bcrypt hash is updated alongside Auth on completion.
async function requestPasswordReset(request: Request): Promise<Response> {
  const body = superjson.parse(await request.text()) as { email?: string };
  const email = String(body.email ?? "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return json(request, { message: "Informe um e-mail válido." }, 400);
  }

  const { data: user } = await db.from("users")
    .select("id,email,auth_user_id")
    .ilike("email", email)
    .maybeSingle();

  // Do not reveal whether an email belongs to an account.
  if (!user) return json(request, { ok: true });

  let authUserId = user.auth_user_id;
  if (!authUserId) {
    const temporaryPassword = `${crypto.randomUUID()}-${crypto.randomUUID()}!aA9`;
    const { data: created, error: createError } = await db.auth.admin.createUser({
      email: user.email,
      password: temporaryPassword,
      email_confirm: true,
    });
    if (createError || !created.user) {
      console.error("Password recovery could not initialize auth account", createError?.message);
      return json(request, { message: "Não foi possível iniciar a recuperação desta conta. Tente novamente mais tarde." }, 503);
    }
    const { error: linkError } = await db.from("users")
      .update({ auth_user_id: created.user.id })
      .eq("id", user.id);
    if (linkError) {
      await db.auth.admin.deleteUser(created.user.id);
      console.error("Password recovery could not link auth account", linkError.message);
      return json(request, { message: "Não foi possível iniciar a recuperação desta conta. Tente novamente mais tarde." }, 503);
    }
    authUserId = created.user.id;
  }

  const { error } = await authClient.auth.resetPasswordForEmail(user.email, {
    redirectTo: "https://robsonc4rv4lho.github.io/entrelinhas-apk/login?reset=1",
  });
  if (error) {
    console.error("Supabase password recovery email failed", error.message);
    return json(request, { message: "O serviço de e-mail não conseguiu enviar o link agora. Tente novamente mais tarde." }, 503);
  }
  return json(request, { ok: true });
}

async function resetPassword(request: Request): Promise<Response> {
  const current = await currentUser(request);
  if (!current) return json(request, { message: "O link expirou ou não é válido. Solicite uma nova recuperação." }, 401);

  const body = superjson.parse(await request.text()) as { newPassword?: string };
  const newPassword = String(body.newPassword ?? "");
  if (newPassword.length < 8) {
    return json(request, { message: "Use uma senha com pelo menos 8 caracteres." }, 400);
  }

  // Update the legacy bcrypt hash as well: it remains the bridge for existing accounts.
  const passwordHash = await bcrypt.hash(newPassword, 10);
  const { error: hashError } = await db.from("user_passwords")
    .upsert({ user_id: current.user.id, password_hash: passwordHash }, { onConflict: "user_id" });
  if (hashError) throw hashError;

  const { error } = await db.auth.admin.updateUserById(current.authUser.id, { password: newPassword });
  if (error) throw error;

  await db.from("login_attempts").delete()
    .eq("email", String(current.user.email).toLowerCase())
    .eq("success", false);
  return json(request, { ok: true });
}

async function refreshAuth(request: Request): Promise<Response> {
  const body = superjson.parse(await request.text()) as { refreshToken?: string };
  if (!body.refreshToken) return json(request, { message: "Sessão expirada. Entre novamente." }, 401);
  const { data, error } = await authClient.auth.refreshSession({ refresh_token: body.refreshToken });
  if (error || !data.session) return json(request, { message: "Sessão expirada. Entre novamente." }, 401);
  return json(request, authSessionDto(data.session));
}

async function session(request: Request): Promise<Response> {
  const current = await currentUser(request);
  if (!current) return json(request, { error: "Not authenticated" }, 401);
  return json(request, { user: userDto(current.user) });
}

async function logout(request: Request): Promise<Response> {
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (token) await db.auth.admin.signOut(token, "global");
  return json(request, { success: true });
}

async function requireUser(request: Request) {
  const current = await currentUser(request);
  return current;
}

function exploratoryIndex(answers: number[]) {
  const axes = {
    disposicao: [1],
    energia: [6],
    sentido: [9],
    resiliencia: [3, 4],
    vinculos: [8],
  } as const;
  const points = (value: number) => Math.round(((Math.max(1, Math.min(5, value)) - 1) / 4) * 100);
  const result: Record<string, number | null> = {};
  for (const [axis, questions] of Object.entries(axes)) {
    const values = questions.map((n) => answers[n - 1]).filter((v) => Number.isFinite(v) && v >= 1 && v <= 5).map(points);
    result[axis] = values.length ? Math.round(values.reduce((a, b) => a + b, 0) / values.length) : null;
  }
  const values = Object.values(result).filter((v): v is number => v !== null);
  return {
    indiceGeral: values.length ? Math.round(values.reduce((a, b) => a + b, 0) / values.length) : null,
    eixos: result,
    aviso: "Este índice é apenas para reflexão pessoal-exploratória; não é avaliação clínica oficial da OMS/WHO-5 e não substitui atendimento profissional.",
    versaoMapa: "exploratorio-v2-2026-11-27",
  };
}

async function entriesGet(request: Request): Promise<Response> {
  const current = await requireUser(request);
  if (!current) return json(request, { error: "Entre na sua conta para acessar seus registros." }, 401);
  const [entryResult, prefResult] = await Promise.all([
    db.from("wellbeing_entries").select("*").eq("user_id", current.user.id).order("entry_date", { ascending: false }).limit(365),
    db.from("wellbeing_preferences").select("reminder_enabled,reminder_time,timezone").eq("user_id", current.user.id).maybeSingle(),
  ]);
  if (entryResult.error) throw entryResult.error;
  const entries = (entryResult.data ?? []).map((row: any) => ({
    id: String(row.id),
    entryDate: String(row.entry_date).slice(0, 10),
    dailyAnswers: row.daily_answers ?? [],
    reflectionNote: row.reflection_note ?? "",
    who5Answers: row.who5_answers ?? null,
    who5RawScore: row.who5_raw_score ?? null,
    who5PercentScore: row.who5_percent_score ?? null,
    resultadoWho5: row.resultado_who5 ?? null,
  }));
  const pref = prefResult.data;
  return json(request, {
    entries,
    preferences: pref ? {
      reminderEnabled: pref.reminder_enabled,
      reminderTime: pref.reminder_time,
      timezone: pref.timezone,
    } : { reminderEnabled: true, reminderTime: "20:00", timezone: "America/Sao_Paulo" },
  });
}

async function entriesPost(request: Request): Promise<Response> {
  const current = await requireUser(request);
  if (!current) return json(request, { error: "Sua sessão expirou. Entre novamente." }, 401);
  const input = superjson.parse(await request.text()) as any;
  const answers = input.dailyAnswers;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(input.entryDate ?? "")) ||
      !Array.isArray(answers) || answers.length !== 10 ||
      answers.some((v: unknown) => !Number.isInteger(v) || Number(v) < 0 || Number(v) > 5) ||
      String(input.reflectionNote ?? "").length > 4000) {
    return json(request, { error: "Confira a data e as dez respostas antes de salvar." }, 400);
  }
  const { data: previous } = await db.from("wellbeing_entries")
    .select("who5_answers,who5_raw_score,who5_percent_score")
    .eq("user_id", current.user.id).eq("entry_date", input.entryDate).maybeSingle();
  const who5 = input.who5Answers ?? previous?.who5_answers ?? null;
  const raw = Array.isArray(who5) ? who5.reduce((sum: number, value: number) => sum + value, 0) : previous?.who5_raw_score ?? null;
  const percent = raw === null ? null : raw * 4;
  const resultado = {
    ...exploratoryIndex(answers),
    dataCalculo: new Date().toISOString(),
    versaoQuestionario: "v2",
    questionSnapshot: input.questionSnapshot ?? null,
    tipoCalculo: "registro-novo",
  };
  const { error } = await db.from("wellbeing_entries").upsert({
    user_id: current.user.id,
    entry_date: input.entryDate,
    daily_answers: answers,
    reflection_note: String(input.reflectionNote ?? "").trim(),
    who5_answers: who5,
    who5_raw_score: raw,
    who5_percent_score: percent,
    resultado_who5: resultado,
    updated_at: new Date().toISOString(),
  }, { onConflict: "user_id,entry_date" });
  if (error) throw error;
  await db.from("wellbeing_preferences").upsert({ user_id: current.user.id }, { onConflict: "user_id", ignoreDuplicates: true });
  return json(request, { success: true, who5RawScore: raw, who5PercentScore: percent });
}

async function reflectionsGet(request: Request): Promise<Response> {
  const current = await requireUser(request);
  if (!current) return json(request, { error: "Sua sessão expirou. Entre novamente." }, 401);
  const { data, error } = await db.from("wellbeing_reflections").select("*")
    .eq("user_id", current.user.id).order("entry_date", { ascending: false }).limit(365);
  if (error) throw error;
  return json(request, { reflections: (data ?? []).map((row: any) => ({
    entryDate: String(row.entry_date).slice(0, 10),
    emotion: row.emotion,
    situation: row.situation,
    thought: row.thought,
    nextAction: row.next_action,
    updatedAt: row.updated_at,
  })) });
}

async function reflectionsPost(request: Request): Promise<Response> {
  const current = await requireUser(request);
  if (!current) return json(request, { error: "Sua sessão expirou. Entre novamente." }, 401);
  const input = superjson.parse(await request.text()) as any;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(input.entryDate ?? "")) ||
      !["compreender", "agir", "completa"].includes(input.section ?? "completa")) {
    return json(request, { error: "Confira a data e a seção da reflexão." }, 400);
  }
  const { data: old } = await db.from("wellbeing_reflections").select("*")
    .eq("user_id", current.user.id).eq("entry_date", input.entryDate).maybeSingle();
  const section = input.section ?? "completa";
  const values = {
    user_id: current.user.id,
    entry_date: input.entryDate,
    emotion: input.emotion ?? old?.emotion ?? "",
    situation: section === "agir" ? (old?.situation ?? "") : (input.situation ?? ""),
    thought: section === "agir" ? (old?.thought ?? "") : (input.thought ?? ""),
    next_action: section === "compreender" ? (old?.next_action ?? "") : (input.nextAction ?? ""),
    updated_at: new Date().toISOString(),
  };
  const { error } = await db.from("wellbeing_reflections").upsert(values, { onConflict: "user_id,entry_date" });
  if (error) throw error;
  return json(request, { success: true });
}

async function breathingGet(request: Request): Promise<Response> {
  const { data } = await db.from("app_feature_flags").select("enabled").eq("feature_key", "breathing_pause").maybeSingle();
  return json(request, { enabled: data?.enabled ?? true });
}

async function breathingPost(request: Request): Promise<Response> {
  const current = await requireUser(request);
  if (!current) return json(request, { error: "Entre na sua conta administrativa." }, 401);
  if (current.user.role !== "admin") return json(request, { error: "Somente administradores podem alterar essa ferramenta." }, 403);
  const body = await request.json() as { enabled?: unknown };
  if (typeof body.enabled !== "boolean") return json(request, { error: "Informe se a ferramenta deve ficar habilitada." }, 400);
  const { error } = await db.from("app_feature_flags").upsert({
    feature_key: "breathing_pause",
    enabled: body.enabled,
    updated_at: new Date().toISOString(),
  }, { onConflict: "feature_key" });
  if (error) throw error;
  return json(request, { enabled: body.enabled });
}

async function clearEntries(request: Request): Promise<Response> {
  const current = await requireUser(request);
  if (!current) return json(request, { error: "Entre novamente para apagar seus registros." }, 401);
  const { error } = await db.from("wellbeing_entries").delete().eq("user_id", current.user.id);
  if (error) throw error;
  return json(request, { success: true });
}


async function archiveOwner(request: Request) {
  const current = await requireUser(request);
  if (!current || current.user.role !== "admin") return null;
  return current;
}

async function archiveEntriesGet(request: Request): Promise<Response> {
  const current = await archiveOwner(request);
  if (!current) return json(request, { error: "Acesso reservado à conta proprietária." }, 401);
  const { data, error } = await db.from("archive_entries").select("*")
    .eq("user_id", current.user.id)
    .order("source_order", { ascending: true, nullsFirst: false })
    .order("created_at", { ascending: false });
  if (error) throw error;
  const entries = await Promise.all((data ?? []).map(async (row: any) => {
    const mediaItems = await Promise.all((Array.isArray(row.media_items) ? row.media_items : []).map(async (item: any) => {
      if (item.kind !== "photo" || !item.path) return item;
      const { data: signed } = await db.storage.from("archive-media").createSignedUrl(item.path, 3600);
      return { ...item, filename: item.path, url: signed?.signedUrl ?? "" };
    }));
    return {
      id: row.id, entryDate: row.entry_date, title: row.title, bodyHtml: row.body_html,
      excerpt: row.excerpt, movementIndex: row.movement_index, isSpecial: row.is_special,
      mediaItems, editorialNote: row.editorial_note, futureQuestion: row.future_question,
    };
  }));
  return json(request, { entries });
}

async function archiveEntryPost(request: Request): Promise<Response> {
  const current = await archiveOwner(request);
  if (!current) return json(request, { error: "Acesso reservado à conta proprietária." }, 401);
  const input = superjson.parse(await request.text()) as any;
  const entryDate = String(input.entryDate ?? "").trim();
  const title = String(input.title ?? "").trim();
  const body = String(input.bodyHtml ?? "").trim();
  const movementIndex = Number(input.movementIndex ?? 5);
  if (!entryDate || entryDate.length > 100 || !title || title.length > 180 ||
      !body || body.length > 100000 || !Number.isInteger(movementIndex) || movementIndex < 0 || movementIndex > 5) {
    return json(request, { error: "Confira a data, o título e o texto da lembrança." }, 400);
  }
  const id = crypto.randomUUID();
  const excerpt = String(input.excerpt ?? body.replace(/<[^>]*>/g, " ").trim().slice(0, 220)).slice(0, 500);
  const { data, error } = await db.from("archive_entries").insert({
    id, user_id: current.user.id, entry_date: entryDate, title, body_html: body.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\n/g, "<br>"),
    excerpt, movement_index: movementIndex, is_special: false, is_original: false,
    media_items: [], created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
  }).select("*").single();
  if (error) throw error;
  return json(request, { entry: {
    id: data.id, entryDate: data.entry_date, title: data.title, bodyHtml: data.body_html,
    excerpt: data.excerpt, movementIndex: data.movement_index, isSpecial: data.is_special, mediaItems: [],
  } });
}

async function archiveMediaPost(request: Request): Promise<Response> {
  const current = await archiveOwner(request);
  if (!current) return json(request, { error: "Acesso reservado à conta proprietária." }, 401);
  const input = superjson.parse(await request.text()) as any;
  const entryId = String(input.entryId ?? "");
  const title = String(input.title ?? "").trim();
  let parsed: URL;
  try { parsed = new URL(String(input.url ?? "")); } catch { return json(request, { error: "Informe um link válido do YouTube ou Spotify." }, 400); }
  const host = parsed.hostname.toLowerCase().replace(/^www\./, "");
  const kind = ["youtube.com", "youtu.be", "music.youtube.com"].includes(host)
    ? "youtube" : ["open.spotify.com", "spotify.com"].includes(host) ? "spotify" : null;
  if (!entryId || !title || title.length > 180 || !kind || parsed.protocol !== "https:") {
    return json(request, { error: "Use um título e um link HTTPS do YouTube ou Spotify." }, 400);
  }
  const { data: entry, error: readError } = await db.from("archive_entries").select("media_items")
    .eq("id", entryId).eq("user_id", current.user.id).maybeSingle();
  if (readError) throw readError;
  if (!entry) return json(request, { error: "Esta lembrança não foi encontrada." }, 404);
  const items = Array.isArray(entry.media_items) ? entry.media_items : [];
  const url = parsed.toString();
  if (items.some((item: any) => item.url === url)) return json(request, { mediaItems: items });
  const mediaItems = [...items, { title, url, kind }];
  const { error } = await db.from("archive_entries").update({ media_items: mediaItems, updated_at: new Date().toISOString() })
    .eq("id", entryId).eq("user_id", current.user.id);
  if (error) throw error;
  return json(request, { mediaItems });
}

async function archivePhotoPresignPost(request: Request): Promise<Response> {
  const current = await archiveOwner(request);
  if (!current) return json(request, { error: "Acesso reservado à conta proprietária." }, 401);
  const input = superjson.parse(await request.text()) as any;
  const entryId = String(input.entryId ?? "");
  const contentType = String(input.contentType ?? "");
  const allowed = ["image/jpeg", "image/png", "image/webp", "image/gif"];
  const sizeBytes = Number(input.sizeBytes);
  if (!entryId || !allowed.includes(contentType) || !Number.isInteger(sizeBytes) || sizeBytes < 1 || sizeBytes > 12582912) {
    return json(request, { error: "Envie JPG, PNG, WebP ou GIF de até 12 MB." }, 400);
  }
  const { data: entry } = await db.from("archive_entries").select("id").eq("id", entryId).eq("user_id", current.user.id).maybeSingle();
  if (!entry) return json(request, { error: "Esta lembrança não foi encontrada." }, 404);
  const ext = ({ "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif" } as Record<string,string>)[contentType];
  const path = `${current.user.id}/${entryId}/${crypto.randomUUID()}.${ext}`;
  const { data, error } = await db.storage.from("archive-media").createSignedUploadUrl(path, { upsert: false });
  if (error || !data?.signedUrl) throw error ?? new Error("Não foi possível preparar o envio.");
  return json(request, { path, signedUrl: data.signedUrl });
}

async function archivePhotoAttachPost(request: Request): Promise<Response> {
  const current = await archiveOwner(request);
  if (!current) return json(request, { error: "Acesso reservado à conta proprietária." }, 401);
  const input = superjson.parse(await request.text()) as any;
  const entryId = String(input.entryId ?? "");
  const path = String(input.path ?? "");
  const title = String(input.title ?? "Fotografia").trim().slice(0, 180);
  if (!entryId || !path.startsWith(`${current.user.id}/${entryId}/`)) {
    return json(request, { error: "Arquivo inválido para esta lembrança." }, 400);
  }
  const { data: entry, error: readError } = await db.from("archive_entries").select("media_items")
    .eq("id", entryId).eq("user_id", current.user.id).maybeSingle();
  if (readError) throw readError;
  if (!entry) return json(request, { error: "Esta lembrança não foi encontrada." }, 404);
  const { data: signed } = await db.storage.from("archive-media").createSignedUrl(path, 3600);
  if (!signed?.signedUrl) return json(request, { error: "A fotografia não chegou ao armazenamento." }, 400);
  const mediaItems = [...(Array.isArray(entry.media_items) ? entry.media_items : []), { title, path, kind: "photo" }];
  const { error } = await db.from("archive_entries").update({ media_items: mediaItems, updated_at: new Date().toISOString() })
    .eq("id", entryId).eq("user_id", current.user.id);
  if (error) throw error;
  return json(request, { mediaItems });
}


async function archiveImportPost(request: Request): Promise<Response> {
  const current = await archiveOwner(request);
  if (!current) return json(request, { error: "Acesso reservado à conta proprietária." }, 401);
  const input = superjson.parse(await request.text()) as any;
  const source = Array.isArray(input) ? input : input.entries;
  if (!Array.isArray(source) || source.length < 1 || source.length > 250) {
    return json(request, { error: "O backup deve conter entre 1 e 250 memórias." }, 400);
  }
  let rows: any[];
  try {
    rows = source.map((item: any, index: number) => {
    const id = String(item.id ?? "").trim();
    const title = String(item.title ?? "").trim();
    const body = String(item.body_html ?? item.bodyHtml ?? item.body ?? "");
    const entryDate = String(item.entry_date ?? item.entryDate ?? item.date ?? "").trim();
    const movement = Number(item.movement_index ?? item.movementIndex ?? 5);
    if (!id || id.length > 128 || !title || title.length > 180 || !body || body.length > 100000 ||
        !entryDate || entryDate.length > 100 || !Number.isInteger(movement) || movement < 0 || movement > 5) {
      throw new Error(`Backup inválido na memória ${index + 1}.`);
    }
    return {
      id, user_id: current.user.id, entry_date: entryDate, title, body_html: body,
      excerpt: String(item.excerpt ?? "").slice(0, 500),
      movement_index: movement,
      is_special: Boolean(item.is_special ?? item.isSpecial),
      is_original: Boolean(item.is_original ?? item.isOriginal),
      source_order: Number.isInteger(Number(item.source_order ?? item.sourceOrder)) ? Number(item.source_order ?? item.sourceOrder) : index + 1,
      media_items: Array.isArray(item.media_items ?? item.mediaItems) ? (item.media_items ?? item.mediaItems) : [],
      editorial_note: item.editorial_note ?? item.editorialNote ?? null,
      future_question: item.future_question ?? item.futureQuestion ?? null,
      created_at: item.created_at ?? item.createdAt ?? new Date().toISOString(),
      updated_at: item.updated_at ?? item.updatedAt ?? new Date().toISOString(),
    };
    });
  } catch (error) {
    return json(request, { error: error instanceof Error ? error.message : "O backup contém uma memória inválida." }, 400);
  }
  if (rows.filter((row: any) => row.is_special).length > 1) {
    return json(request, { error: "O backup contém mais de uma peça especial do TCC." }, 400);
  }
  const { data, error } = await db.from("archive_entries").upsert(rows, { onConflict: "id", ignoreDuplicates: true }).select("id");
  if (error) throw error;
  return json(request, { success: true, received: rows.length, imported: data?.length ?? 0 });
}

async function handle(request: Request): Promise<Response> {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: headersFor(request) });
  const pathname = new URL(request.url).pathname;
  const route = pathname
    .replace(/^\/functions\/v1\/entrelinhas-api\/?/, "")
    .replace(/^\/entrelinhas-api\/?/, "")
    .replace(/^\/+/, "");
  try {
    if (route === "auth/login_with_password" && request.method === "POST") return await login(request);
    if (route === "auth/register_with_password" && request.method === "POST") return await register(request);
    if (route === "auth/session" && request.method === "GET") return await session(request);
    if (route === "auth/refresh" && request.method === "POST") return await refreshAuth(request);
    if (route === "auth/logout" && request.method === "POST") return await logout(request);
    if (route === "auth/request_password_reset" && request.method === "POST") return await requestPasswordReset(request);
    if (route === "auth/reset_password" && request.method === "POST") return await resetPassword(request);
    if (route === "archive_import" && request.method === "POST") return await archiveImportPost(request);
    if (route === "archive_entries" && request.method === "GET") return await archiveEntriesGet(request);
    if (route === "archive_entries" && request.method === "POST") return await archiveEntryPost(request);
    if (route === "archive_media" && request.method === "POST") return await archiveMediaPost(request);
    if (route === "archive_photo_presign" && request.method === "POST") return await archivePhotoPresignPost(request);
    if (route === "archive_photo_attach" && request.method === "POST") return await archivePhotoAttachPost(request);
    if (route === "wellbeing_entries" && request.method === "GET") return await entriesGet(request);
    if (route === "wellbeing_entries" && request.method === "POST") return await entriesPost(request);
    if (route === "wellbeing_reflections" && request.method === "GET") return await reflectionsGet(request);
    if (route === "wellbeing_reflections" && request.method === "POST") return await reflectionsPost(request);
    if (route === "wellbeing_clear" && request.method === "POST") return await clearEntries(request);
    if (route === "breathing_feature" && request.method === "GET") return await breathingGet(request);
    if (route === "breathing_feature" && request.method === "POST") return await breathingPost(request);
    if (route === "wellbeing_admin" && request.method === "GET") return json(request, { error: "Painel administrativo ainda não foi migrado." }, 501);
    return json(request, { error: "Endpoint não encontrado." }, 404);
  } catch (error) {
    console.error("Entrelinhas API error", error instanceof Error ? error.message : "unknown");
    return json(request, { error: "Não foi possível concluir a operação. Tente novamente." }, 500);
  }
}

Deno.serve(handle);
