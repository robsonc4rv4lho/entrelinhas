import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Activity, ArrowLeft, CalendarDays, Clock3, RefreshCw, ShieldCheck, Users, UserRoundCheck, Wind, Play, Pause, RotateCcw } from "lucide-react";
import { AdminRoute } from "../components/ProtectedRoute";
import { Button } from "../components/Button";
import { getWellbeingAdmin, AdminDashboardOutput } from "../endpoints/wellbeing_admin_GET.schema";
import { getBreathingFeature } from "../endpoints/breathing_feature_GET.schema";
import { setBreathingFeature } from "../endpoints/breathing_feature_POST.schema";
import styles from "./admin.module.css";

const formatDate = (value: string) => new Date(`${value}T12:00:00-03:00`).toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "short", timeZone: "America/Sao_Paulo" });
const formatDateTime = (value: string) => new Date(value).toLocaleString("pt-BR", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Sao_Paulo" });
const formatOptionalDateTime = (value: string | null) => value ? formatDateTime(value) : "Ainda não registrado";

const breathDurations = [
  { label: "1 minuto", seconds: 60 },
  { label: "2 minutos", seconds: 120 },
  { label: "5 minutos", seconds: 300 },
  { label: "Livre", seconds: 0 },
];

function BreathingLab() {
  const [duration, setDuration] = useState(60);
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(false);
  const [finished, setFinished] = useState(false);
  const cyclePosition = elapsed % 12;
  const phase = cyclePosition < 4 ? "Inspire devagar" : cyclePosition < 5 ? "Faça uma pausa" : "Expire suavemente";
  const phaseClass = cyclePosition < 4 ? "inhale" : cyclePosition < 5 ? "pause" : "exhale";
  const remaining = duration > 0 ? Math.max(0, duration - elapsed) : elapsed;
  const clock = (seconds: number) => `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;

  useEffect(() => {
    if (!running) return;
    const interval = window.setInterval(() => {
      setElapsed((current) => {
        const next = current + 1;
        if (duration > 0 && next >= duration) {
          window.setTimeout(() => { setRunning(false); setFinished(true); }, 0);
          return duration;
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [running, duration]);

  const chooseDuration = (seconds: number) => {
    if (running) return;
    setDuration(seconds); setElapsed(0); setFinished(false);
  };
  const reset = () => { setRunning(false); setElapsed(0); setFinished(false); };

  return <section className={styles.breathLab} aria-labelledby="breath-lab-title">
    <div className={styles.breathIntro}><span className={styles.breathIcon}><Wind size={20}/></span><div><div className={styles.eyebrow}>LABORATÓRIO DO ENTRELINHAS · TESTE ADM</div><h2 id="breath-lab-title">Pausa de Descompressão</h2><p>Um intervalo para desacelerar e respirar no seu ritmo.</p></div></div>
    <div className={styles.durationChoices} role="group" aria-label="Duração do exercício">
      {breathDurations.map((item) => <button type="button" key={item.label} onClick={() => chooseDuration(item.seconds)} disabled={running} aria-pressed={duration === item.seconds} className={duration === item.seconds ? styles.durationActive : ""}>{item.label}</button>)}
    </div>
    <div className={styles.breathPractice}>
      <div className={`${styles.breathOrb} ${running ? styles[phaseClass] : ""}`} aria-hidden="true"><span>{running ? phase : finished ? "Pausa concluída" : "No seu ritmo"}</span></div>
      <strong className={styles.breathClock} aria-live="off">{clock(remaining)}</strong>
      <p className={styles.breathHint} aria-live="polite">{finished ? "Você chegou ao fim desta pausa. Observe como está se sentindo, sem se cobrar." : running ? phase + ". Se prender a respiração incomodar, respire naturalmente." : "Escolha um tempo e comece quando se sentir pronto."}</p>
      <div className={styles.breathActions}>
        <Button onClick={() => { if (finished) { reset(); setRunning(true); return; } setRunning((value) => !value); setFinished(false); }}><Play size={15}/>{running ? "Pausar exercício" : finished ? "Fazer outra pausa" : elapsed > 0 ? "Retomar" : "Começar"}</Button>
        {(elapsed > 0 || finished) && <Button variant="outline" onClick={reset}><RotateCcw size={15}/>Reiniciar</Button>}
      </div>
      <small className={styles.breathDisclaimer}>Prática de bem-estar, não tratamento. Você pode parar a qualquer momento e respirar naturalmente.</small>
    </div>
  </section>;
}

function AdminDashboard() {
  const [data, setData] = useState<AdminDashboardOutput | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [breathingEnabled, setBreathingEnabled] = useState(false);
  const [breathingSaving, setBreathingSaving] = useState(false);
  const [breathingNotice, setBreathingNotice] = useState("");
  const load = useCallback(async () => {
    setLoading(true); setError("");
    try { setData(await getWellbeingAdmin()); }
    catch (err) { setError(err instanceof Error ? err.message : "Não foi possível carregar os indicadores."); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => { getBreathingFeature().then((result) => setBreathingEnabled(result.enabled)).catch(() => setBreathingNotice("Não foi possível consultar o estado atual da ferramenta.")); }, []);

  const toggleBreathingFeature = async () => {
    setBreathingSaving(true); setBreathingNotice("");
    try {
      const result = await setBreathingFeature(!breathingEnabled);
      setBreathingEnabled(result.enabled);
      setBreathingNotice(result.enabled ? "Pausa de Descompressão habilitada para todos os usuários." : "Pausa de Descompressão desabilitada para todos os usuários.");
    } catch (err) { setBreathingNotice(err instanceof Error ? err.message : "Não foi possível alterar a ferramenta."); }
    finally { setBreathingSaving(false); }
  };

  const metricCards = data ? [
    { label: "Cadastros totais", value: data.totals.totalUsers, detail: `+${data.totals.newUsers7d} nos últimos 7 dias`, icon: Users },
    { label: "Novos cadastros · 30 dias", value: data.totals.newUsers30d, detail: `${data.totals.newUsers7d} nos últimos 7 dias`, icon: UserRoundCheck },
    { label: "Ativos hoje", value: data.totals.activeToday, detail: "Pessoas com check-in registrado hoje", icon: Activity },
    { label: "Ativos · 7 dias", value: data.totals.active7d, detail: `${data.totals.weeklyAdherencePercent}% da base cadastrada`, icon: CalendarDays },
    { label: "Check-ins · 7 dias", value: data.totals.entries7d, detail: "Registros concluídos na última semana", icon: Clock3 },
    { label: "Retenção da coorte", value: data.retention.percent === null ? "—" : `${data.retention.percent}%`, detail: `${data.retention.returnedUsers} de ${data.retention.cohortSize} pessoas`, icon: UserRoundCheck },
  ] : [];

  return <main className={styles.page}>
    <header className={styles.header}>
      <Link to="/" className={styles.brand}><span className={styles.brandMark}>✳</span><span>ENTRELINHAS<small>PAINEL ADMINISTRATIVO</small></span></Link>
      <Button variant="outline" onClick={() => void load()} disabled={loading}><RefreshCw size={15} className={loading ? styles.spinning : ""}/> Atualizar</Button>
    </header>
    <section className={styles.hero}>
      <Link to="/" className={styles.back}><ArrowLeft size={15}/> Voltar ao diário</Link>
      <div className={styles.eyebrow}>VISÃO GERAL DO PROJETO</div>
      <h1>Crescer com cuidado.</h1>
      <p>Acompanhe os cadastros e a adesão ao Entrelinhas. Os dados de conta ficam restritos à administração; respostas e reflexões pessoais permanecem privadas.</p>
    </section>
    <section className={styles.featureControl} aria-labelledby="breathing-control-title">
      <div className={styles.featureControlCopy}><div className={styles.eyebrow}>CONTROLE DE TESTES</div><h2 id="breathing-control-title">Pausa de Descompressão</h2><p>{breathingEnabled ? "A ferramenta está visível para todos os usuários." : "A ferramenta está oculta para os usuários enquanto você realiza os testes."}</p>{breathingNotice && <small role="status">{breathingNotice}</small>}</div>
      <Button onClick={() => void toggleBreathingFeature()} disabled={breathingSaving}>{breathingSaving ? "Salvando…" : breathingEnabled ? "Desabilitar para todos" : "Habilitar para todos"}</Button>
    </section>
    <BreathingLab />
    {error && <div className={styles.error} role="alert">{error}</div>}
    {loading && !data ? <div className={styles.loading}>Preparando os indicadores…</div> : data && <>
      <section className={styles.metrics} aria-label="Indicadores principais">
        {metricCards.map((metric) => { const Icon = metric.icon; return <article className={styles.metric} key={metric.label}><div className={styles.metricTop}><span>{metric.label}</span><Icon size={18}/></div><strong>{metric.value}</strong><small>{metric.detail}</small></article>; })}
      </section>
      <section className={styles.usersPanel} aria-labelledby="registered-users-title">
        <div className={styles.sectionHeading}>
          <div><div className={styles.eyebrow}>BASE DE CONTAS</div><h2 id="registered-users-title">Usuários cadastrados</h2></div>
          <span>{data.registeredUsers.length} de {data.totals.totalUsers} contas mais recentes</span>
        </div>
        {data.registeredUsers.length ? <div className={styles.userList}>
          {data.registeredUsers.map((user) => <article className={styles.userCard} key={`${user.email}-${user.createdAt ?? "sem-data"}`}>
            <div className={styles.userIdentity}><strong>{user.displayName || "Nome não informado"}</strong><span>{user.email}</span></div>
            <div className={styles.userMeta}><span><CalendarDays size={14}/> Cadastro: {formatOptionalDateTime(user.createdAt)}</span><span><Clock3 size={14}/> Último acesso: {formatOptionalDateTime(user.lastAccessed)}</span></div>
          </article>)}
        </div> : <p className={styles.empty}>Ainda não há contas cadastradas.</p>}
        {data.totals.totalUsers > data.registeredUsers.length && <p className={styles.usersNote}>Exibindo os 100 cadastros mais recentes. O total de contas inclui os registros anteriores.</p>}
      </section>
      <section className={styles.activityPanel}>
        <div className={styles.sectionHeading}><div><div className={styles.eyebrow}>ÚLTIMOS 7 DIAS</div><h2>Atividade diária</h2></div><span>Check-ins registrados</span></div>
        {data.dailyActivity.length ? <div className={styles.activityList}>{data.dailyActivity.map((day) => { const max = Math.max(1, ...data.dailyActivity.map((item) => item.entries)); return <div className={styles.activityRow} key={day.day}><span>{formatDate(day.day)}</span><div className={styles.barTrack}><i style={{ width: `${day.entries / max * 100}%` }}/></div><strong>{day.entries}</strong><small>{day.activeUsers} {day.activeUsers === 1 ? "pessoa ativa" : "pessoas ativas"}</small></div>; })}</div> : <p className={styles.empty}>Ainda não há check-ins registrados neste período.</p>}
      </section>
      <section className={styles.retentionPanel}>
        <div className={styles.retentionIcon}><ShieldCheck size={20}/></div>
        <div><h2>Como calculamos a retenção</h2><p>{data.retention.description}</p><p>O indicador fica indisponível quando ainda não há uma coorte com tempo suficiente para avaliação. Dias sem registro não são preenchidos nem tratados como respostas negativas.</p></div>
      </section>
      <section className={styles.privacy}><ShieldCheck size={17}/><p><strong>Privacidade em primeiro lugar.</strong> {data.privacy}</p></section>
      <footer className={styles.footer}>Indicadores atualizados em {formatDateTime(data.generatedAt)}. Os números representam uso do aplicativo, não eficácia clínica.</footer>
    </>}
  </main>;
}

export default function AdminPage() { return <AdminRoute><AdminDashboard /></AdminRoute>; }
