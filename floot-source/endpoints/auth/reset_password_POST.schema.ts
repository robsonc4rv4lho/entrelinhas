import { z } from "zod";
import superjson from "superjson";

export const schema = z.object({
  newPassword: z.string().min(8, "Use pelo menos 8 caracteres"),
});

export type OutputType = { ok: true };

export const postResetPassword = async (
  body: z.infer<typeof schema>,
  init?: RequestInit
): Promise<OutputType> => {
  const validatedInput = schema.parse(body);
  const result = await fetch(`/_api/auth/reset_password`, {
    method: "POST",
    body: superjson.stringify(validatedInput),
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
    credentials: "omit",
  });

  if (!result.ok) {
    const errorData = superjson.parse<{ message: string }>(await result.text());
    throw new Error(errorData.message || "Não foi possível redefinir a senha");
  }

  return superjson.parse<OutputType>(await result.text());
};
