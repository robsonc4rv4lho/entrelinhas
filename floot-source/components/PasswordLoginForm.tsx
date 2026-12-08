import React, { useState } from "react";
import { z } from "zod";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Form,
  FormControl,
  FormItem,
  FormLabel,
  FormMessage,
   10	  useForm,
   11	} from "./Form";
   12	import { Input } from "./Input";
   13	import { Button } from "./Button";
   14	import { Spinner } from "./Spinner";
   15	import { PasswordResetForm } from "./PasswordResetForm";
   16	import styles from "./PasswordLoginForm.module.css";
   17	import {
   18	  schema,
   19	  postLogin,
   20	} from "../endpoints/auth/login_with_password_POST.schema";
   21	import { useAuth } from "../helpers/useAuth";
   22	
   23	export type LoginFormData = z.infer<typeof schema>;
   24	
   25	interface PasswordLoginFormProps {
   26	  className?: string;
   27	}
   28	
   29	export const PasswordLoginForm: React.FC<PasswordLoginFormProps> = ({
   30	  className,
   31	}) => {
   32	  const [isLoading, setIsLoading] = useState(false);
   33	  const [error, setError] = useState<string | null>(null);
   34	  const [notice, setNotice] = useState<string | null>(null);
   35	  const [resetting, setResetting] = useState(false);
   36	  const { onLogin } = useAuth();
   37	  const navigate = useNavigate();
   38	  const location = useLocation();
   39	
   40	  const form = useForm({
   41	    defaultValues: {
   42	      email: "",
   43	      password: "",
   44	    },
   45	    schema,
   46	  });
   47	
   48	  const handleSubmit = async (data: LoginFormData) => {
   49	    setError(null);
   50	    setNotice(null);
   51	    setIsLoading(true);
   52	
   53	    try {
   54	      const result = await postLogin(data);
   55	      onLogin(result.user);
   56	      const requestedPath = new URLSearchParams(location.search).get("redirect");
   57	      const safePath = requestedPath && requestedPath.startsWith("/") && !requestedPath.startsWith("//") ? requestedPath : "/";
   58	      setTimeout(() => navigate(safePath), 200);
   59	    } catch (err) {
   60	      console.error("Login error:", err);
   61	      setError(
   62	        err instanceof Error ? err.message : "Não foi possível entrar. Tente novamente."
   63	      );
   64	    } finally {
   65	      setIsLoading(false);
   66	    }
   67	  };
   68	
   69	  // Keep "Esqueci minha senha" reachable: it is the only way back in for an
   70	  // account without a working password (it works even when sign-up is closed).
   71	  if (resetting) {
   72	    return (
   73	      <PasswordResetForm
   74	        className={className}
   75	        defaultEmail={form.values.email}
   76	        onCancel={() => setResetting(false)}
   77	        onDone={() => {
   78	          setResetting(false);
   79	          setError(null);
   80	          setNotice("Senha atualizada. Entre com sua nova senha.");
   81	        }}
   82	      />
   83	    );
   84	  }
   85	
   86	  return (
   87	    <Form {...form}>
   88	      <form
   89	        onSubmit={form.handleSubmit(handleSubmit)}
   90	        className={`${styles.form} ${className || ""}`}
   91	      >
   92	        {notice && <div className={styles.noticeMessage} role="status" aria-live="polite">{notice}</div>}
   93	        {error && <div className={styles.errorMessage} role="alert" aria-live="assertive">{error}</div>}
   94	
   95	        <FormItem name="email">
   96	          <FormLabel>E-mail</FormLabel>
   97	          <FormControl>
   98	            <Input
   99	              placeholder="voce@exemplo.com"
  100	              type="email"
  101	              autoComplete="email"
  102	              disabled={isLoading}
  103	              value={form.values.email}
  104	              onChange={(e) =>
  105	                form.setValues((prev) => ({ ...prev, email: e.target.value }))
  106	              }
  107	            />
  108	          </FormControl>
  109	          <FormMessage />
  110	        </FormItem>
  111	
  112	        <FormItem name="password">
  113	          <FormLabel>Senha</FormLabel>
  114	          <FormControl>
  115	            <Input
  116	              type="password"
  117	              placeholder="••••••••"
  118	              autoComplete="current-password"
  119	              disabled={isLoading}
  120	              value={form.values.password}
  121	              onChange={(e) =>
  122	                form.setValues((prev) => ({
  123	                  ...prev,
  124	                  password: e.target.value,
  125	                }))
  126	              }
  127	            />
  128	          </FormControl>
  129	          <FormMessage />
  130	        </FormItem>
  131	
  132	        <button
  133	          type="button"
  134	          className={styles.forgotButton}
  135	          onClick={() => setResetting(true)}
  136	        >
  137	          Esqueci minha senha
  138	        </button>
  139	
  140	        <Button
  141	          type="submit"
  142	          disabled={isLoading}
  143	          className={styles.submitButton}
  144	        >
  145	          {isLoading ? (
  146	            <span className={styles.loadingText}>
  147	              <Spinner className={styles.spinner} size="sm" />
  148	              Entrando...
  149	            </span>
  150	          ) : (
  151	            "Entrar"
  152	          )}
  153	        </Button>
  154	      </form>
  155	    </Form>
  156	  );
  157	};
  158