import React, { useState } from "react";
import { z } from "zod";
import {
  Form,
  FormControl,
  FormItem,
  FormLabel,
  FormMessage,
  useForm,
} from "./Form";
import { Input } from "./Input";
import { Button } from "./Button";
import styles from "./PasswordResetForm.module.css";
import {
  schema as requestSchema,
  postRequestPasswordReset,
} from "../endpoints/auth/request_password_reset_POST.schema";
import { postResetPassword } from "../endpoints/auth/reset_password_POST.schema";

const codeSchema = z.object({
  code: z.string().trim().min(1, "Digite o código recebido por e-mail"),
  newPassword: z.string().min(8, "Use pelo menos 8 caracteres"),
  confirmPassword: z.string().min(1, "Repita a nova senha"),
});

interface PasswordResetFormProps {
  className?: string;
  defaultEmail?: string;
  /** Called after the password was changed (e.g. go back to the login form). */
  onDone: () => void;
  onCancel: () => void;
}

export const PasswordResetForm: React.FC<PasswordResetFormProps> = ({
  className,
  defaultEmail = "",
  onDone,
  onCancel,
}) => {
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const emailForm = useForm({
    defaultValues: { email: defaultEmail },
    schema: requestSchema,
  });
  const codeForm = useForm({
    defaultValues: { code: "", newPassword: "", confirmPassword: "" },
    schema: codeSchema,
  });

  const sendCode = async (email: string) => {
    setError(null);
    setIsLoading(true);
    try {
      await postRequestPasswordReset({ email });
      setSentTo(email);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível enviar o código.");
    } finally {
      setIsLoading(false);
    }
  };

  const resetPassword = async (data: z.infer<typeof codeSchema>) => {
    if (!sentTo) return;
    if (data.newPassword !== data.confirmPassword) {
      setError("As duas senhas não são iguais.");
      return;
    }
    setError(null);
    setIsLoading(true);
    try {
      await postResetPassword({
        email: sentTo,
        code: data.code,
        newPassword: data.newPassword,
      });
      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível redefinir a senha.");
    } finally {
      setIsLoading(false);
    }
  };

  if (!sentTo) {
    return (
      <Form {...emailForm}>
        <form
          onSubmit={emailForm.handleSubmit((data) => sendCode(data.email))}
          className={`${styles.form} ${className || ""}`}
        >
          <p className={styles.intro}>
            Informe o e-mail da sua conta. Enviaremos um código para você escolher uma nova senha.
          </p>
          {error && <div className={styles.errorMessage} role="alert" aria-live="assertive">{error}</div>}
          <FormItem name="email">
            <FormLabel>E-mail</FormLabel>
            <FormControl>
              <Input
                type="email"
                autoComplete="email"
                placeholder="voce@exemplo.com"
                disabled={isLoading}
                value={emailForm.values.email}
                onChange={(e) =>
                  emailForm.setValues((prev) => ({ ...prev, email: e.target.value }))
                }
              />
            </FormControl>
            <FormMessage />
          </FormItem>
          <Button type="submit" disabled={isLoading} className={styles.submitButton}>
            {isLoading ? "Enviando…" : "Enviar código"}
          </Button>
          <button type="button" className={styles.linkButton} onClick={onCancel}>
            Voltar para entrar
          </button>
        </form>
      </Form>
    );
  }

  return (
    <Form {...codeForm}>
      <form
        onSubmit={codeForm.handleSubmit(resetPassword)}
        className={`${styles.form} ${className || ""}`}
      >
        <p className={styles.intro}>
          Se existir uma conta para {sentTo}, o código foi enviado. Ele expira em 15 minutos.
        </p>
        {error && <div className={styles.errorMessage} role="alert" aria-live="assertive">{error}</div>}
        <FormItem name="code">
          <FormLabel>Código</FormLabel>
          <FormControl>
            <Input
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="12345678"
              disabled={isLoading}
              value={codeForm.values.code}
              onChange={(e) =>
                codeForm.setValues((prev) => ({ ...prev, code: e.target.value }))
              }
            />
          </FormControl>
          <FormMessage />
        </FormItem>
        <FormItem name="newPassword">
          <FormLabel>Nova senha</FormLabel>
          <FormControl>
            <Input
              type="password"
              autoComplete="new-password"
              disabled={isLoading}
              value={codeForm.values.newPassword}
              onChange={(e) =>
                codeForm.setValues((prev) => ({ ...prev, newPassword: e.target.value }))
              }
            />
          </FormControl>
          <FormMessage />
        </FormItem>
        <FormItem name="confirmPassword">
          <FormLabel>Repita a nova senha</FormLabel>
          <FormControl>
            <Input
              type="password"
              autoComplete="new-password"
              disabled={isLoading}
              value={codeForm.values.confirmPassword}
              onChange={(e) =>
                codeForm.setValues((prev) => ({
                  ...prev,
                  confirmPassword: e.target.value,
                }))
              }
            />
          </FormControl>
          <FormMessage />
        </FormItem>
        <Button type="submit" disabled={isLoading} className={styles.submitButton}>
          {isLoading ? "Salvando…" : "Definir nova senha"}
        </Button>
        <button
          type="button"
          className={styles.linkButton}
          disabled={isLoading}
          onClick={() => sendCode(sentTo)}
        >
          Enviar novo código
        </button>
        <button type="button" className={styles.linkButton} onClick={onCancel}>
          Voltar para entrar
        </button>
      </form>
    </Form>
  );
};
  203