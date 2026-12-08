import React, { useState } from "react";
import { z } from "zod";
import {
  Form,
  FormControl,
  FormItem,
  FormLabel,
  FormMessage,
  useForm,
   10	} from "./Form";
   11	import { Input } from "./Input";
   12	import { Button } from "./Button";
   13	import styles from "./PasswordResetForm.module.css";
   14	import {
   15	  schema as requestSchema,
   16	  postRequestPasswordReset,
   17	} from "../endpoints/auth/request_password_reset_POST.schema";
   18	import { postResetPassword } from "../endpoints/auth/reset_password_POST.schema";
   19	
   20	const codeSchema = z.object({
   21	  code: z.string().trim().min(1, "Digite o código recebido por e-mail"),
   22	  newPassword: z.string().min(8, "Use pelo menos 8 caracteres"),
   23	  confirmPassword: z.string().min(1, "Repita a nova senha"),
   24	});
   25	
   26	interface PasswordResetFormProps {
   27	  className?: string;
   28	  defaultEmail?: string;
   29	  /** Called after the password was changed (e.g. go back to the login form). */
   30	  onDone: () => void;
   31	  onCancel: () => void;
   32	}
   33	
   34	export const PasswordResetForm: React.FC<PasswordResetFormProps> = ({
   35	  className,
   36	  defaultEmail = "",
   37	  onDone,
   38	  onCancel,
   39	}) => {
   40	  const [sentTo, setSentTo] = useState<string | null>(null);
   41	  const [isLoading, setIsLoading] = useState(false);
   42	  const [error, setError] = useState<string | null>(null);
   43	
   44	  const emailForm = useForm({
   45	    defaultValues: { email: defaultEmail },
   46	    schema: requestSchema,
   47	  });
   48	  const codeForm = useForm({
   49	    defaultValues: { code: "", newPassword: "", confirmPassword: "" },
   50	    schema: codeSchema,
   51	  });
   52	
   53	  const sendCode = async (email: string) => {
   54	    setError(null);
   55	    setIsLoading(true);
   56	    try {
   57	      await postRequestPasswordReset({ email });
   58	      setSentTo(email);
   59	    } catch (err) {
   60	      setError(err instanceof Error ? err.message : "Não foi possível enviar o código.");
   61	    } finally {
   62	      setIsLoading(false);
   63	    }
   64	  };
   65	
   66	  const resetPassword = async (data: z.infer<typeof codeSchema>) => {
   67	    if (!sentTo) return;
   68	    if (data.newPassword !== data.confirmPassword) {
   69	      setError("As duas senhas não são iguais.");
   70	      return;
   71	    }
   72	    setError(null);
   73	    setIsLoading(true);
   74	    try {
   75	      await postResetPassword({
   76	        email: sentTo,
   77	        code: data.code,
   78	        newPassword: data.newPassword,
   79	      });
   80	      onDone();
   81	    } catch (err) {
   82	      setError(err instanceof Error ? err.message : "Não foi possível redefinir a senha.");
   83	    } finally {
   84	      setIsLoading(false);
   85	    }
   86	  };
   87	
   88	  if (!sentTo) {
   89	    return (
   90	      <Form {...emailForm}>
   91	        <form
   92	          onSubmit={emailForm.handleSubmit((data) => sendCode(data.email))}
   93	          className={`${styles.form} ${className || ""}`}
   94	        >
   95	          <p className={styles.intro}>
   96	            Informe o e-mail da sua conta. Enviaremos um código para você escolher uma nova senha.
   97	          </p>
   98	          {error && <div className={styles.errorMessage} role="alert" aria-live="assertive">{error}</div>}
   99	          <FormItem name="email">
  100	            <FormLabel>E-mail</FormLabel>
  101	            <FormControl>
  102	              <Input
  103	                type="email"
  104	                autoComplete="email"
  105	                placeholder="voce@exemplo.com"
  106	                disabled={isLoading}
  107	                value={emailForm.values.email}
  108	                onChange={(e) =>
  109	                  emailForm.setValues((prev) => ({ ...prev, email: e.target.value }))
  110	                }
  111	              />
  112	            </FormControl>
  113	            <FormMessage />
  114	          </FormItem>
  115	          <Button type="submit" disabled={isLoading} className={styles.submitButton}>
  116	            {isLoading ? "Enviando…" : "Enviar código"}
  117	          </Button>
  118	          <button type="button" className={styles.linkButton} onClick={onCancel}>
  119	            Voltar para entrar
  120	          </button>
  121	        </form>
  122	      </Form>
  123	    );
  124	  }
  125	
  126	  return (
  127	    <Form {...codeForm}>
  128	      <form
  129	        onSubmit={codeForm.handleSubmit(resetPassword)}
  130	        className={`${styles.form} ${className || ""}`}
  131	      >
  132	        <p className={styles.intro}>
  133	          Se existir uma conta para {sentTo}, o código foi enviado. Ele expira em 15 minutos.
  134	        </p>
  135	        {error && <div className={styles.errorMessage}>{error}</div>}
  136	        <FormItem name="code">
  137	          <FormLabel>Código</FormLabel>
  138	          <FormControl>
  139	            <Input
  140	              inputMode="numeric"
  141	              autoComplete="one-time-code"
  142	              placeholder="12345678"
  143	              disabled={isLoading}
  144	              value={codeForm.values.code}
  145	              onChange={(e) =>
  146	                codeForm.setValues((prev) => ({ ...prev, code: e.target.value }))
  147	              }
  148	            />
  149	          </FormControl>
  150	          <FormMessage />
  151	        </FormItem>
  152	        <FormItem name="newPassword">
  153	          <FormLabel>Nova senha</FormLabel>
  154	          <FormControl>
  155	            <Input
  156	              type="password"
  157	              autoComplete="new-password"
  158	              disabled={isLoading}
  159	              value={codeForm.values.newPassword}
  160	              onChange={(e) =>
  161	                codeForm.setValues((prev) => ({ ...prev, newPassword: e.target.value }))
  162	              }
  163	            />
  164	          </FormControl>
  165	          <FormMessage />
  166	        </FormItem>
  167	        <FormItem name="confirmPassword">
  168	          <FormLabel>Repita a nova senha</FormLabel>
  169	          <FormControl>
  170	            <Input
  171	              type="password"
  172	              autoComplete="new-password"
  173	              disabled={isLoading}
  174	              value={codeForm.values.confirmPassword}
  175	              onChange={(e) =>
  176	                codeForm.setValues((prev) => ({
  177	                  ...prev,
  178	                  confirmPassword: e.target.value,
  179	                }))
  180	              }
  181	            />
  182	          </FormControl>
  183	          <FormMessage />
  184	        </FormItem>
  185	        <Button type="submit" disabled={isLoading} className={styles.submitButton}>
  186	          {isLoading ? "Salvando…" : "Definir nova senha"}
  187	        </Button>
  188	        <button
  189	          type="button"
  190	          className={styles.linkButton}
  191	          disabled={isLoading}
  192	          onClick={() => sendCode(sentTo)}
  193	        >
  194	          Enviar novo código
  195	        </button>
  196	        <button type="button" className={styles.linkButton} onClick={onCancel}>
  197	          Voltar para entrar
  198	        </button>
  199	      </form>
  200	    </Form>
  201	  );
  202	};
  203