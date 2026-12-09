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
import { clearPasswordRecoverySession, hasPasswordRecoverySession } from "../../src/apiBridge";

const passwordSchema = z.object({
  newPassword: z.string().min(8, "Use pelo menos 8 caracteres"),
  confirmPassword: z.string().min(1, "Repita a nova senha"),
});

interface PasswordResetFormProps {
  className?: string;
  defaultEmail?: string;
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
  const hasRecovery = hasPasswordRecoverySession();
  const isExpiredLink = new URLSearchParams(window.location.search).get("reset") === "1" && !hasRecovery;

  const emailForm = useForm({
    defaultValues: { email: defaultEmail },
    schema: requestSchema,
  });
  const passwordForm = useForm({
    defaultValues: { newPassword: "", confirmPassword: "" },
    schema: passwordSchema,
  });

  const sendLink = async (email: string) => {
    setError(null);
    setIsLoading(true);
    try {
      await postRequestPasswordReset({ email });
      setSentTo(email);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível enviar o link.");
    } finally {
      setIsLoading(false);
    }
  };

  const savePassword = async (data: z.infer<typeof passwordSchema>) => {
    if (data.newPassword !== data.confirmPassword) {
      setError("As duas senhas não são iguais.");
      return;
    }
    setError(null);
    setIsLoading(true);
    try {
      await postResetPassword({ newPassword: data.newPassword });
      clearPasswordRecoverySession();
      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível redefinir a senha.");
    } finally {
      setIsLoading(false);
    }
  };

  if (hasRecovery) {
    return (
      <Form {...passwordForm}>
        <form onSubmit={passwordForm.handleSubmit(savePassword)} className={`${styles.form} ${className || ""}`}>
          <p className={styles.intro}>Escolha uma nova senha para voltar ao seu espaço.</p>
          {error && <div className={styles.errorMessage}>{error}</div>}
          <FormItem name="newPassword">
            <FormLabel>Nova senha</FormLabel>
            <FormControl>
              <Input type="password" autoComplete="new-password" disabled={isLoading} value={passwordForm.values.newPassword} onChange={(e) => passwordForm.setValues((prev) => ({ ...prev, newPassword: e.target.value }))} />
            </FormControl>
            <FormMessage />
          </FormItem>
          <FormItem name="confirmPassword">
            <FormLabel>Repita a nova senha</FormLabel>
            <FormControl>
              <Input type="password" autoComplete="new-password" disabled={isLoading} value={passwordForm.values.confirmPassword} onChange={(e) => passwordForm.setValues((prev) => ({ ...prev, confirmPassword: e.target.value }))} />
            </FormControl>
            <FormMessage />
          </FormItem>
          <Button type="submit" disabled={isLoading} className={styles.submitButton}>{isLoading ? "Salvando…" : "Definir nova senha"}</Button>
        </form>
      </Form>
    );
  }

  if (sentTo) {
    return (
      <div className={`${styles.form} ${className || ""}`}>
        <p className={styles.intro}>Se existir uma conta para <strong>{sentTo}</strong>, enviaremos um link para redefinir sua senha. Abra o e-mail e acesse o link neste mesmo navegador.</p>
        <button type="button" className={styles.linkButton} onClick={onCancel}>Voltar para entrar</button>
      </div>
    );
  }

  return (
    <Form {...emailForm}>
      <form onSubmit={emailForm.handleSubmit((data) => sendLink(data.email))} className={`${styles.form} ${className || ""}`}>
        <p className={styles.intro}>{isExpiredLink ? "Este link não está mais válido. Solicite uma nova recuperação." : "Informe o e-mail da sua conta. Enviaremos um link seguro para você escolher uma nova senha."}</p>
        {error && <div className={styles.errorMessage}>{error}</div>}
        <FormItem name="email">
          <FormLabel>E-mail</FormLabel>
          <FormControl>
            <Input type="email" autoComplete="email" placeholder="voce@exemplo.com" disabled={isLoading} value={emailForm.values.email} onChange={(e) => emailForm.setValues((prev) => ({ ...prev, email: e.target.value }))} />
          </FormControl>
          <FormMessage />
        </FormItem>
        <Button type="submit" disabled={isLoading} className={styles.submitButton}>{isLoading ? "Enviando…" : "Enviar link de recuperação"}</Button>
        <button type="button" className={styles.linkButton} onClick={onCancel}>Voltar para entrar</button>
      </form>
    </Form>
  );
};
