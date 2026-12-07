import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Activity, ArrowLeft, CalendarDays, Clock3, RefreshCw, ShieldCheck, Users, UserRoundCheck, Wind, Play, Pause, RotateCcw } from "lucide-react";
import { AdminRoute } from "../components/ProtectedRoute";
import { Button } from "../components/Button";
import { getWellbeingAdmin, AdminDashboardOutput } from "../endpoints/wellbeing_admin_GET.schema";
import { getBreathingFeature } from "../endpoints/breathing_feature_GET.schema";
import { setBreathingFeature } from "../endpoints/breathing_feature_POST.schema";
import styles from "./admin.module.css";
   10	
   11	const formatDate = (value: string) => new Date(`${value}T12:00:00-03:00`).toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "short", timeZone: "America/Sao_Paulo" });
   12	const formatDateTime = (value: string) => new Date(value).toLocaleString("pt-BR", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Sao_Paulo" });
   13	const formatOptionalDateTime = (value: string | null) => value ? formatDateTime(value) : "Ainda não registrado";
   14	
   15	const breathDurations = [
   16	  { label: "1 minuto", seconds: 60 },
   17	  { label: "2 minutos", seconds: 120 },
   18	  { label: "5 minutos", seconds: 300 },
   19	  { label: "Livre", seconds: 0 },
   20	];
   21	
   22	function BreathingLab() {
   23	  const [duration, setDuration] = useState(60);
   24	  const [elapsed, setElapsed] = useState(0);
   25	  const [running, setRunning] = useState(false);
   26	  const [finished, setFinished] = useState(false);
   27	  const cyclePosition = elapsed % 12;
   28	  const phase = cyclePosition < 4 ? "Inspire devagar" : cyclePosition < 5 ? "Faça uma pausa" : "Expire suavemente";
   29	  const phaseClass = cyclePosition < 4 ? "inhale" : cyclePosition < 5 ? "pause" : "exhale";
   30	  const remaining = duration > 0 ? Math.max(0, duration - elapsed) : elapsed;
   31	  const clock = (seconds: number) => `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
   32	
   33	  useEffect(() => {
   34	    if (!running) return;
   35	    const interval = window.setInterval(() => {
   36	      setElapsed((current) => {
   37	        const next = current + 1;
   38	        if (duration > 0 && next >= duration) {
   39	          window.setTimeout(() => { setRunning(false); setFinished(true); }, 0);
   40	          return duration;
   41	        }
   42	        return next;
   43	      });
   44	    }, 1000);
   45	    return () => window.clearInterval(interval);
   46	  }, [running, duration]);
   47	
   48	  const chooseDuration = (seconds: number) => {
   49	    if (running) return;
   50	    setDuration(seconds); setElapsed(0); setFinished(false);
   51	  };
   52	  const reset = () => { setRunning(false); setElapsed(0); setFinished(false); };
   53	
   54	  return <section className={styles.breathLab} aria-labelledby="breath-lab-title">
   55	    <div className={styles.breathIntro}><span className={styles.breathIcon}><Wind size={20}/></span><div><div className={styles.eyebrow}>LABORATÓRIO DO ENTRELINHAS · TESTE ADM</div><h2 id="breath-lab-title">Pausa de Descompressão</h2><p>Um intervalo para desacelerar e respirar no seu ritmo.</p></div></div>
   56	    <div className={styles.durationChoices} role="group" aria-label="Duração do exercício">
   57	      {breathDurations.map((item) => <button type="button" key={item.label} onClick={() => chooseDuration(item.seconds)} disabled={running} aria-pressed={duration === item.seconds} className={duration === item.seconds ? styles.durationActive : ""}>{item.label}</button>)}
   58	    </div>
   59	    <div className={styles.breathPractice}>
   60	      <div className={`${styles.breathOrb} ${running ? styles[phaseClass] : ""}`} aria-hidden="true"><span>{running ? phase : finished ? "Pausa concluída" : "No seu ritmo"}</span></div>
   61	      <strong className={styles.breathClock} aria-live="off">{clock(remaining)}</strong>
   62	      <p className={styles.breathHint} aria-live="polite">{finished ? "Você chegou ao fim desta pausa. Observe como está se sentindo, sem se cobrar." : running ? phase + ". Se prender a respiração incomodar, respire naturalmente." : "Escolha um tempo e comece quando se sentir pronto."}</p>
   63	      <div className={styles.breathActions}>
   64	        <Button onClick={() => { if (finished) { reset(); setRunning(true); return; } setRunning((value) => !value); setFinished(false); }}><Play size={15}/>{running ? "Pausar exercício" : finished ? "Fazer outra pausa" : elapsed > 0 ? "Retomar" : "Começar"}</Button>
   65	        {(elapsed > 0 || finished) && <Button variant="outline" onClick={reset}><RotateCcw size={15}/>Reiniciar</Button>}
   66	      </div>
   67	      <small className={styles.breathDisclaimer}>Prática de bem-estar, não tratamento. Você pode parar a qualquer momento e respirar naturalmente.</small>
   68	    </div>
   69	  </section>;
   70	}
   71	
   72	function AdminDashboard() {
   73	  const [data, setData] = useState<AdminDashboardOutput | null>(null);
   74	  const [loading, setLoading] = useState(true);
   75	  const [error, setError] = useState("");
   76	  const [breathingEnabled, setBreathingEnabled] = useState(false);
   77	  const [breathingSaving, setBreathingSaving] = useState(false);
   78	  const [breathingNotice, setBreathingNotice] = useState("");
   79	  const load = useCallback(async () => {
   80	    setLoading(true); setError("");
   81	    try { setData(await getWellbeingAdmin()); }
   82	    catch (err) { setError(err instanceof Error ? err.message : "Não foi possível carregar os indicadores."); }
   83	    finally { setLoading(false); }
   84	  }, []);
   85	  useEffect(() => { void load(); }, [load]);
   86	  useEffect(() => { getBreathingFeature().then((result) => setBreathingEnabled(result.enabled)).catch(() => setBreathingNotice("Não foi possível consultar o estado atual da ferramenta.")); }, []);
   87	
   88	  const toggleBreathingFeature = async () => {
   89	    setBreathingSaving(true); setBreathingNotice("");
   90	    try {
   91	      const result = await setBreathingFeature(!breathingEnabled);
   92	      setBreathingEnabled(result.enabled);
   93	      setBreathingNotice(result.enabled ? "Pausa de Descompressão habilitada para todos os usuários." : "Pausa de Descompressão desabilitada para todos os usuários.");
   94	    } catch (err) { setBreathingNotice(err instanceof Error ? err.message : "Não foi possível alterar a ferramenta."); }
   95	    finally { setBreathingSaving(false); }
   96	  };
   97	
   98	  const metricCards = data ? [
   99	    { label: "Cadastros totais", value: data.totals.totalUsers, detail: `+${data.totals.newUsers7d} nos últimos 7 dias`, icon: Users },
  100	    { label: "Novos cadastros · 30 dias", value: data.totals.newUsers30d, detail: `${data.totals.newUsers7d} nos últimos 7 dias`, icon: UserRoundCheck },
  101	    { label: "Ativos hoje", value: data.totals.activeToday, detail: "Pessoas com check-in registrado hoje", icon: Activity },
  102	    { label: "Ativos · 7 dias", value: data.totals.active7d, detail: `${data.totals.weeklyAdherencePercent}% da base cadastrada`, icon: CalendarDays },
  103	    { label: "Check-ins · 7 dias", value: data.totals.entries7d, detail: "Registros concluídos na última semana", icon: Clock3 },
  104	    { label: "Retenção da coorte", value: data.retention.percent === null ? "—" : `${data.retention.percent}%`, detail: `${data.retention.returnedUsers} de ${data.retention.cohortSize} pessoas`, icon: UserRoundCheck },
  105	  ] : [];
  106	
  107	  return <main className={styles.page}>
  108	    <header className={styles.header}>
  109	      <Link to="/" className={styles.brand}><span className={styles.brandMark}>✳</span><span>ENTRELINHAS<small>PAINEL ADMINISTRATIVO</small></span></Link>
  110	      <Button variant="outline" onClick={() => void load()} disabled={loading}><RefreshCw size={15} className={loading ? styles.spinning : ""}/> Atualizar</Button>
  111	    </header>
  112	    <section className={styles.hero}>
  113	      <Link to="/" className={styles.back}><ArrowLeft size={15}/> Voltar ao diário</Link>
  114	      <div className={styles.eyebrow}>VISÃO GERAL DO PROJETO</div>
  115	      <h1>Crescer com cuidado.</h1>
  116	      <p>Acompanhe os cadastros e a adesão ao Entrelinhas. Os dados de conta ficam restritos à administração; respostas e reflexões pessoais permanecem privadas.</p>
  117	    </section>
  118	    <section className={styles.featureControl} aria-labelledby="breathing-control-title">
  119	      <div className={styles.featureControlCopy}><div className={styles.eyebrow}>CONTROLE DE TESTES</div><h2 id="breathing-control-title">Pausa de Descompressão</h2><p>{breathingEnabled ? "A ferramenta está visível para todos os usuários." : "A ferramenta está oculta para os usuários enquanto você realiza os testes."}</p>{breathingNotice && <small role="status">{breathingNotice}</small>}</div>
  120	      <Button onClick={() => void toggleBreathingFeature()} disabled={breathingSaving}>{breathingSaving ? "Salvando…" : breathingEnabled ? "Desabilitar para todos" : "Habilitar para todos"}</Button>
  121	    </section>
  122	    <BreathingLab />
  123	    {error && <div className={styles.error} role="alert">{error}</div>}
  124	    {loading && !data ? <div className={styles.loading}>Preparando os indicadores…</div> : data && <>
  125	      <section className={styles.metrics} aria-label="Indicadores principais">
  126	        {metricCards.map((metric) => { const Icon = metric.icon; return <article className={styles.metric} key={metric.label}><div className={styles.metricTop}><span>{metric.label}</span><Icon size={18}/></div><strong>{metric.value}</strong><small>{metric.detail}</small></article>; })}
  127	      </section>
  128	      <section className={styles.usersPanel} aria-labelledby="registered-users-title">
  129	        <div className={styles.sectionHeading}>
  130	          <div><div className={styles.eyebrow}>BASE DE CONTAS</div><h2 id="registered-users-title">Usuários cadastrados</h2></div>
  131	          <span>{data.registeredUsers.length} de {data.totals.totalUsers} contas mais recentes</span>
  132	        </div>
  133	        {data.registeredUsers.length ? <div className={styles.userList}>
  134	          {data.registeredUsers.map((user) => <article className={styles.userCard} key={`${user.email}-${user.createdAt ?? "sem-data"}`}>
  135	            <div className={styles.userIdentity}><strong>{user.displayName || "Nome não informado"}</strong><span>{user.email}</span></div>
  136	            <div className={styles.userMeta}><span><CalendarDays size={14}/> Cadastro: {formatOptionalDateTime(user.createdAt)}</span><span><Clock3 size={14}/> Último acesso: {formatOptionalDateTime(user.lastAccessed)}</span></div>
  137	          </article>)}
  138	        </div> : <p className={styles.empty}>Ainda não há contas cadastradas.</p>}
  139	        {data.totals.totalUsers > data.registeredUsers.length && <p className={styles.usersNote}>Exibindo os 100 cadastros mais recentes. O total de contas inclui os registros anteriores.</p>}
  140	      </section>
  141	      <section className={styles.activityPanel}>
  142	        <div className={styles.sectionHeading}><div><div className={styles.eyebrow}>ÚLTIMOS 7 DIAS</div><h2>Atividade diária</h2></div><span>Check-ins registrados</span></div>
  143	        {data.dailyActivity.length ? <div className={styles.activityList}>{data.dailyActivity.map((day) => { const max = Math.max(1, ...data.dailyActivity.map((item) => item.entries)); return <div className={styles.activityRow} key={day.day}><span>{formatDate(day.day)}</span><div className={styles.barTrack}><i style={{ width: `${day.entries / max * 100}%` }}/></div><strong>{day.entries}</strong><small>{day.activeUsers} {day.activeUsers === 1 ? "pessoa ativa" : "pessoas ativas"}</small></div>; })}</div> : <p className={styles.empty}>Ainda não há check-ins registrados neste período.</p>}
  144	      </section>
  145	      <section className={styles.retentionPanel}>
  146	        <div className={styles.retentionIcon}><ShieldCheck size={20}/></div>
  147	        <div><h2>Como calculamos a retenção</h2><p>{data.retention.description}</p><p>O indicador fica indisponível quando ainda não há uma coorte com tempo suficiente para avaliação. Dias sem registro não são preenchidos nem tratados como respostas negativas.</p></div>
  148	      </section>
  149	      <section className={styles.privacy}><ShieldCheck size={17}/><p><strong>Privacidade em primeiro lugar.</strong> {data.privacy}</p></section>
  150	      <footer className={styles.footer}>Indicadores atualizados em {formatDateTime(data.generatedAt)}. Os números representam uso do aplicativo, não eficácia clínica.</footer>
  151	    </>}
  152	  </main>;
  153	}
  154	
  155	export default function AdminPage() { return <AdminRoute><AdminDashboard /></AdminRoute>; }