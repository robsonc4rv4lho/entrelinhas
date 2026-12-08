import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Bookmark, CalendarDays, Check, ChevronRight, Cloud, Heart, LogOut, MoonStar, Pause, Play, RotateCcw, Wind, X } from "lucide-react";
import { Button } from "../components/Button";
import { UserRoute } from "../components/ProtectedRoute";
import { useAuth } from "../helpers/useAuth";
import { disablePush } from "../helpers/pushClient";
import { getWellbeingEntries, Entry } from "../endpoints/wellbeing_entries_GET.schema";
import { postWellbeingEntry } from "../endpoints/wellbeing_entries_POST.schema";
import { postWellbeingClear } from "../endpoints/wellbeing_clear_POST.schema";
import { getBreathingFeature } from "../endpoints/breathing_feature_GET.schema";
import { getWellbeingReflections, SavedReflection } from "../endpoints/wellbeing_reflections_GET.schema";
import { postWellbeingReflection } from "../endpoints/wellbeing_reflections_POST.schema";
import styles from "./_index.module.css";

const questions = [
  { title: "Como você se sentiu ao começar o dia?", tag: "COMEÇO DO DIA", image: "/_cdn/static/dfea85e3-f51e-4696-9dea-bede7bf003c8.png", scale: ["Muito mal", "Mal", "Nem bem, nem mal", "Bem", "Muito bem"] },
  { title: "Quanto você percebeu pequenos momentos ou detalhes ao longo do dia?", tag: "PEQUENOS DETALHES", image: "/_cdn/static/14c6929e-918f-47e7-8b96-a86333066021.png", scale: ["Em nenhum momento", "Raramente", "Em poucos momentos", "Em muitos momentos", "Ao longo de boa parte do dia"] },
  { title: "Como foi lidar com seus pensamentos hoje?", tag: "MUNDO INTERIOR", image: "/_cdn/static/d6c4a1e0-807b-4b5d-aaf0-480c747a67a0.png", scale: ["Muito difícil", "Difícil", "Às vezes difícil, às vezes tranquilo", "Tranquilo", "Muito tranquilo"] },
  { title: "Quando surgiram desafios, como você conseguiu lidar com eles?", tag: "ENFRENTAMENTO", image: "/_cdn/static/0c26faa9-d31e-4bf3-be33-9d0fb58c0a26.png", scale: ["Não consegui lidar", "Tive muita dificuldade", "Consegui lidar em parte", "Consegui lidar bem", "Lidei com tranquilidade"] },
  { title: "Com que frequência algo fez bem a você hoje?", tag: "UM RESPIRO BOM", image: "/_cdn/static/2c57513d-04d9-4c8e-89ee-bc898abbb972.png", scale: ["Em nenhum momento", "Raramente", "Em alguns momentos", "Muitas vezes", "Ao longo de boa parte do dia"] },
  { title: "Como foi sua energia ao longo do dia?", tag: "RITMO E ENERGIA", image: "/_cdn/static/292a9496-8a3d-4ec4-8f99-c555f80944c8.png", scale: ["Muito baixa", "Baixa", "Moderada", "Boa", "Muito boa"] },
  { title: "Quanto seu dia correspondeu ao que você gostaria?", tag: "OLHAR COM GENTILEZA", image: "/_cdn/static/5b683220-ee98-44b6-812d-7a514bfefff7.png", scale: ["Nada", "Pouco", "Em parte", "Bastante", "Quase totalmente"] },
  { title: "Como se sentiu nas suas relações hoje?", tag: "CONEXÃO", image: "/_cdn/static/26bc07c7-223b-4687-ad2e-36465f86beae.png", scale: ["Desconectado(a)", "Pouco conectado(a)", "Nem conectado(a), nem desconectado(a)", "Conectado(a)", "Muito conectado(a)"] },
  { title: "Quanto de esperança ou expectativa positiva você sente em relação aos próximos dias?", tag: "ESPERANÇA", image: "/_cdn/static/9d17850e-1bf5-45b5-a450-439b149099bd.png", scale: ["Nenhuma", "Pouca", "Alguma", "Bastante", "Muita"] },
  { title: "Como você avalia seu bem-estar hoje?", tag: "RETRATO DO DIA", image: "/_cdn/static/4ea3d67d-b9ca-4b61-acb1-f607b735c131.png", scale: ["Muito ruim", "Ruim", "Nem bom, nem ruim", "Bom", "Muito bom"] },
];
const legacyQuestions = [
  { title: "Como você acordou e se sentiu hoje?", scale: ["Muito difícil", "Um pouco difícil", "Mais ou menos", "Bem", "Muito bem"] },
  { title: "O que mais chamou sua atenção hoje?", scale: ["Nada em especial", "Pouca coisa", "Alguns detalhes", "Várias coisas", "Muita coisa"] },
  { title: "Como foi lidar com seus pensamentos hoje?", scale: ["Muito difícil", "Difícil", "Alternando", "Tranquilo", "Muito tranquilo"] },
  { title: "Quais foram seus maiores desafios hoje?", scale: ["Muito difíceis", "Difíceis", "Um pouco de cada", "Consegui lidar", "Lidei bem"] },
  { title: "O que te fez se sentir bem hoje?", scale: ["Nada em especial", "Quase nada", "Um instante", "Alguns momentos", "Vários momentos"] },
  { title: "Como foi sua energia ao longo do dia?", scale: ["Muito baixa", "Baixa", "Mediana", "Boa", "Muito boa"] },
  { title: "O que você gostaria de ter vivido diferente hoje?", scale: ["Muita coisa", "Algumas coisas", "Ainda não sei", "Poucas coisas", "Nada em especial"] },
  { title: "Como se sentiu nas suas relações hoje?", scale: ["Desconectado(a)", "Pouco conectado(a)", "Entre os dois", "Conectado(a)", "Muito conectado(a)"] },
  { title: "O que você ainda quer para os próximos dias?", scale: ["Ainda não sei", "Descanso", "Um pouco de leveza", "Novas possibilidades", "Algo importante"] },
  { title: "Como está o seu bem-estar hoje?", scale: ["Muito delicado", "Um pouco delicado", "Variável", "Bem", "Muito bem"] },
];
const scenes = [
  {
    id: "coragem", emotion: "CORAGEM", title: "Dar um passo sem ter todas as respostas",
    quote: "Coragem não é ausência de medo. Às vezes, é apenas escolher o próximo passo possível.",
    reflection: "Pense em algo que você vem adiando ou atravessando. Qual seria o menor gesto honesto que respeita seus limites hoje?",
    image: "/_cdn/static/ac3a0c6e-909e-441e-9050-592d531498e3.png",
    cycles: [
      ["Você não precisa enxergar o caminho inteiro para reconhecer o passo que está ao seu alcance.", "Que incerteza merece ser acolhida antes de você decidir o que fazer?"],
      ["Pedir ajuda também pode ser um gesto de coragem.", "Em que parte da caminhada seria possível dividir o peso com alguém?"],
      ["Há coragem em mudar de rota quando o caminho deixou de fazer sentido.", "O que você pode rever sem transformar a mudança em fracasso?"]
    ]
  },
  {
    id: "forca", emotion: "FORÇA", title: "Reconhecer o que ajuda a permanecer",
    quote: "Força não é suportar tudo. É perceber o que sustenta você — e o que já precisa de cuidado.",
    reflection: "Observe pessoas, hábitos, lugares e pausas que oferecem apoio. O que pode ser aproximado da sua rotina, mesmo em pequena medida?",
    image: "/_cdn/static/8c3df4b7-dc87-4f6a-a755-2d5d948ee330.png",
    cycles: [
      ["Descanso, vínculo e cuidado também são formas de força.", "O que tem sustentado você e merece receber mais espaço?"],
      ["Você não precisa transformar todo cansaço em prova de resistência.", "Que limite seria cuidadoso reconhecer neste momento?"],
      ["Às vezes, continuar é aceitar apoio e reorganizar o peso.", "Quem ou o que poderia tornar esta semana um pouco menos pesada?"]
    ]
  },
  {
    id: "sabedoria", emotion: "SABEDORIA", title: "Escutar antes de escolher",
    quote: "Sabedoria não é saber tudo. É criar espaço para compreender melhor o que importa.",
    reflection: "Antes de buscar uma resposta definitiva, tente distinguir o que você sente, o que sabe e o que ainda precisa descobrir.",
    image: "/_cdn/static/0ebf97a5-8421-427f-9fc6-2b8292f7a156.png",
    cycles: [
      ["Nem toda pergunta precisa de uma resposta imediata.", "O que fica mais claro quando você se permite observar sem pressa?"],
      ["Compreender seus limites também orienta escolhas.", "Que decisão pode esperar até você ter mais clareza ou apoio?"],
      ["Aprender com o caminho não exige apagar o que foi difícil.", "Que experiência recente trouxe uma informação importante sobre suas necessidades?"]
    ]
  }
];
const getDayPeriod = (date = new Date()) => {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(date);
  const hour = Number(parts.find((part) => part.type === "hour")?.value ?? 0);
  const minute = Number(parts.find((part) => part.type === "minute")?.value ?? 0);
  const time = hour * 60 + minute;
  return time >= 360 && time < 720 ? "morning" : time >= 720 && time < 1020 ? "afternoon" : time >= 1020 && time < 1200 ? "sunset" : "night";
};
const localDate = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
const dateLabel = (date: string) => new Date(date + "T12:00:00-03:00").toLocaleDateString("pt-BR", { day: "numeric", month: "short", timeZone: "America/Sao_Paulo" });
type ModalKind = "question" | "history" | "breathing" | "support" | null;

function QuestionCard({ index, answered, onOpen }: { index: number; answered: boolean; onOpen: () => void }) {
  const q = questions[index];
  return <button type="button" className={styles.questionCard} onClick={onOpen} aria-label={`Pergunta ${index + 1}: ${q.title}. ${answered ? "Respondida. Abrir para editar." : "Toque para responder."}`} style={{ backgroundImage: `linear-gradient(180deg,rgba(15,14,23,.18),rgba(15,14,23,.92)),url("${q.image}")` }}>
    <div className={styles.questionTop}><span className={styles.questionNumber}>{String(index + 1).padStart(2, "0")}</span>{answered && <span className={styles.answered}><Check size={13}/> Respondida</span>}</div>
    <div className={styles.questionBottom}><span className={styles.eyebrow}>{q.tag}</span><h3>{q.title}</h3><span className={styles.arrowButton} aria-hidden="true"><ArrowRight size={19}/></span></div>
  </button>;
}

function MovieSceneCard({ scene, saved, onToggle }: { scene: { id: string; emotion: string; title: string; quote: string; reflection: string; image: string }; saved: boolean; onToggle: () => void }) {
  return <article className={styles.sceneCard} style={{ backgroundImage: `linear-gradient(180deg,rgba(0,0,0,.08),rgba(0,0,0,.88)),url("${scene.image}")` }}>
    <span className={styles.sceneEmotion}>{scene.emotion}</span>
    <div className={styles.sceneContent}><h3>{scene.title}</h3><p>{scene.quote}</p><div className={styles.sceneReflection}><span>PARA LEVAR COM VOCÊ</span>{scene.reflection}</div>
    <button className={styles.saveScene} onClick={onToggle} aria-pressed={saved} aria-label={saved ? "Remover dos guardados" : "Guardar reflexão"}><Bookmark size={16} fill={saved ? "currentColor" : "none"}/><span>{saved ? "Guardado" : "Guardar"}</span></button></div>
  </article>;
}

function EntrelinhasApp() {
  const { authState, logout } = useAuth();
  const [answers, setAnswers] = useState<number[]>(Array(10).fill(0));
  const [unsure, setUnsure] = useState<boolean[]>(Array(10).fill(false));
  const [note, setNote] = useState("");
  const [emotion, setEmotion] = useState("");
  const [reflectionSituation, setReflectionSituation] = useState("");
  const [reflectionThought, setReflectionThought] = useState("");
  const [nextAction, setNextAction] = useState("");
  const [savedReflections, setSavedReflections] = useState<SavedReflection[]>([]);
  const [savingReflection, setSavingReflection] = useState(false);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [modal, setModal] = useState<ModalKind>(null);
  const [activeQuestion, setActiveQuestion] = useState(0);
  const [breathDuration, setBreathDuration] = useState(60);
  const [breathElapsed, setBreathElapsed] = useState(0);
  const [breathRunning, setBreathRunning] = useState(false);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [legacyFavoritePositions, setLegacyFavoritePositions] = useState<number[]>([]);
  const [favoritesLoaded, setFavoritesLoaded] = useState(false);
  const [loadedDraftScope, setLoadedDraftScope] = useState<string | null>(null);
  const [dayPeriod, setDayPeriod] = useState(getDayPeriod);
  const [today, setToday] = useState(localDate);
  const modalRef = useRef<HTMLElement | null>(null);
  const dailyScenes = useMemo(() => {
    const epoch = new Date("2026-01-01T12:00:00-03:00").getTime();
    const elapsedDays = Math.max(0, Math.floor((new Date(today + "T12:00:00-03:00").getTime() - epoch) / 86400000));
    const cycle = Math.floor(elapsedDays / 30);
    const edition = cycle % 3;
    return scenes.map((scene) => ({ ...scene, id: `${scene.id}-ciclo-${cycle + 1}`, quote: scene.cycles[edition][0], reflection: scene.cycles[edition][1] }));
  }, [today]);
  const firstName = authState.type === "authenticated" ? authState.user.displayName.trim().split(/\s+/)[0] : "";
  const localDraftKey = authState.type === "authenticated" ? `entrelinhas-ui-v1:${authState.user.id}` : null;
  const draftScope = localDraftKey ? `${localDraftKey}:${today}` : null;
  const answeredCount = answers.filter((v, i) => v > 0 || unsure[i]).length;
  const complete = answeredCount >= 5;
  const todayEntry = entries.find((entry) => entry.entryDate === today);
  const todayEntryLegacy = Boolean(todayEntry && todayEntry.resultadoWho5?.versaoQuestionario !== "v2");
  const cycleEntries = useMemo(() => {
    const start = new Date(today + "T12:00:00-03:00"); start.setDate(start.getDate() - 13);
    const startKey = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(start);
    return entries.filter((entry) => entry.entryDate >= startKey && entry.entryDate <= today);
  }, [entries, today]);
  const breathRemaining = Math.max(0, breathDuration - breathElapsed);
  const breathPhase = breathElapsed % 12 < 4 ? "Inspire suavemente" : breathElapsed % 12 < 5 ? "Faça uma pausa" : "Expire devagar";
  const actionIdeas: Record<string, string[]> = {
    "Tristeza": ["Falar com alguém de confiança", "Fazer algo simples que costuma me acolher", "Permitir um descanso sem me cobrar"],
    "Ansiedade ou preocupação": ["Anotar o que está sob meu controle", "Dividir uma preocupação em um passo pequeno", "Fazer uma pausa e respirar naturalmente"],
    "Frustração": ["Rever o que era realisticamente possível hoje", "Escolher uma próxima ação pequena", "Reconhecer algo que consegui fazer"],
    "Irritação": ["Fazer uma pausa antes de responder", "Identificar qual limite ou necessidade foi afetado", "Retomar a conversa quando estiver mais disponível"],
    "Solidão": ["Enviar uma mensagem simples a alguém", "Buscar um espaço seguro de convivência", "Pensar em quem me faz sentir acolhido"],
    "Cansaço ou sobrecarga": ["Adiar uma tarefa que pode esperar", "Atender uma necessidade básica e descansar", "Pedir ajuda com uma coisa específica"],
    "Alegria ou tranquilidade": ["Guardar o que contribuiu para esse momento", "Compartilhar algo bom com alguém", "Reservar espaço para repetir algo que me fez bem"],
    "Uma mistura / ainda não sei": ["Dar nome a uma sensação no corpo", "Escrever livremente por dois minutos", "Escolher uma pausa sem precisar explicar tudo"],
  };

  useEffect(() => {
    const refreshClock = () => {
      if (document.visibilityState === "hidden") return;
      setDayPeriod(getDayPeriod());
      setToday(localDate());
    };
    const timer = window.setInterval(refreshClock, 60_000);
    document.addEventListener("visibilitychange", refreshClock);
    window.addEventListener("focus", refreshClock);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refreshClock);
      window.removeEventListener("focus", refreshClock);
    };
  }, []);

  useEffect(() => {
    if (!localDraftKey) return;
    setFavoritesLoaded(false);
    setAnswers(Array(10).fill(0));
    setUnsure(Array(10).fill(false));
    setNote("");
    setFavorites([]);
    setLegacyFavoritePositions([]);
    try {
      const raw = localStorage.getItem(localDraftKey);
      if (raw) {
        const data = JSON.parse(raw) as { date?: string; answers?: number[]; unsure?: boolean[]; note?: string; favorites?: Array<string | number> };
        if (data.date === today) { if (data.answers?.length === 10) setAnswers(data.answers); if (data.unsure?.length === 10) setUnsure(data.unsure); setNote(data.note ?? ""); }
        // Favoritos novos usam IDs estáveis. Índices antigos são ignorados porque
        // não permitem identificar com segurança qual frase foi guardada em outro dia.
        setFavorites(Array.isArray(data.favorites) ? data.favorites.filter((value): value is string => typeof value === "string") : []);
        setLegacyFavoritePositions(Array.isArray(data.favorites) ? data.favorites.filter((value): value is number => typeof value === "number") : []);
      }
    } catch {}
    setLoadedDraftScope(draftScope);
    setFavoritesLoaded(true);
    getWellbeingEntries().then((result) => {
      setEntries(result.entries);
      const entry = result.entries.find((item) => item.entryDate === today);
      if (entry?.resultadoWho5?.versaoQuestionario === "v2") { setAnswers(entry.dailyAnswers); setUnsure(entry.dailyAnswers.map((v) => v === 0)); setNote(entry.reflectionNote); setSaved(true); }
      else if (entry) setNotice("Seu registro de hoje foi feito em uma versão anterior das perguntas e foi preservado. A nova jornada poderá ser registrada sem substituir esse conteúdo a partir de amanhã.");
    }).catch((err) => setError(err instanceof Error ? err.message : "Não foi possível carregar seus registros."))
      .finally(() => setLoading(false));
    getWellbeingReflections().then((result) => {
      setSavedReflections(result.reflections);
      const reflection = result.reflections.find((item) => item.entryDate === today);
      if (reflection) { setEmotion(reflection.emotion); setReflectionSituation(reflection.situation); setReflectionThought(reflection.thought); setNextAction(reflection.nextAction); }
    }).catch(() => {});
    getBreathingFeature().catch(() => ({ enabled: true })).then((result) => { if (result.enabled) setNotice(""); });
  }, [today, localDraftKey]);

  useEffect(() => {
    if (!favoritesLoaded || !localDraftKey || loadedDraftScope !== draftScope) return;
    try { localStorage.setItem(localDraftKey, JSON.stringify({ date: today, answers, unsure, note, favorites, legacyFavoritePositions })); } catch {}
  }, [favoritesLoaded, loadedDraftScope, draftScope, localDraftKey, today, answers, unsure, note, favorites, legacyFavoritePositions]);

  useEffect(() => {
    if (!breathRunning) return;
    const timer = window.setInterval(() => setBreathElapsed((n) => Math.min(breathDuration, n + 1)), 1000);
    return () => window.clearInterval(timer);
  }, [breathRunning, breathDuration]);
  useEffect(() => { if (breathElapsed >= breathDuration && breathRunning) setBreathRunning(false); }, [breathElapsed, breathDuration, breathRunning]);

  useEffect(() => {
    if (!modal) return;
    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    modalRef.current?.querySelector<HTMLElement>(".modalClose")?.focus();

    const handleDialogKeys = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setModal(null);
        setBreathRunning(false);
        return;
      }
      if (event.key !== "Tab") return;
      const focusable = modalRef.current?.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      if (!focusable?.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", handleDialogKeys);
    return () => {
      document.removeEventListener("keydown", handleDialogKeys);
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus();
    };
  }, [modal]);

  const save = async () => {
    if (!complete || todayEntryLegacy) return;
    setSaving(true); setError(""); setNotice("");
    try {
      await postWellbeingEntry({ entryDate: today, dailyAnswers: answers.map((v, i) => unsure[i] ? 0 : v), reflectionNote: note.trim(), who5Answers: null, questionSnapshot: questions.map(({ title, scale }) => ({ title, scale })) });
      const result = await getWellbeingEntries(); setEntries(result.entries); setSaved(true); setNotice("Seu registro foi guardado e sincronizado com sua conta.");
    } catch (err) { setError(err instanceof Error ? err.message : "Não foi possível salvar o registro."); }
    finally { setSaving(false); }
  };
  const saveReflection = async (section: "compreender" | "agir") => {
    setSavingReflection(true); setError(""); setNotice("");
    try {
      await postWellbeingReflection({ entryDate: today, section, emotion, situation: reflectionSituation.trim(), thought: reflectionThought.trim(), nextAction: nextAction.trim() });
      const result = await getWellbeingReflections();
      setSavedReflections(result.reflections);
      setNotice(section === "compreender"
        ? "Sua reflexão de Compreender foi salva na sua conta."
        : "Seu próximo passo foi salvo na sua conta.");
    } catch (err) { setError(err instanceof Error ? err.message : "Não foi possível salvar sua reflexão."); }
    finally { setSavingReflection(false); }
  };
  const chooseAnswer = (value: number, isUnsure = false) => {
    setAnswers((old) => old.map((v, i) => i === activeQuestion ? (isUnsure ? 0 : value) : v));
    setUnsure((old) => old.map((v, i) => i === activeQuestion ? isUnsure : v));
  };
  const closeModal = () => { setModal(null); setBreathRunning(false); };
  const clearEntries = async () => {
    if (!confirm("Apagar permanentemente todos os seus registros sincronizados com esta conta? Esta ação não pode ser desfeita.")) return;
    try { await postWellbeingClear(); setEntries([]); setAnswers(Array(10).fill(0)); setUnsure(Array(10).fill(false)); setNote(""); setSaved(false); setNotice("Seus registros foram apagados da conta."); }
    catch (err) { setError(err instanceof Error ? err.message : "Não foi possível apagar os registros."); }
  };

  if (loading) return <main className={`${styles.app} ${styles[dayPeriod]}`}><div className={styles.loading}><MoonStar size={26}/><p>Preparando seu espaço...</p></div></main>;
  return <main className={`${styles.app} ${styles[dayPeriod]}`} data-period={dayPeriod}>
    <header className={styles.header}>
      <Link to="/" className={styles.brand}><span className={styles.brandMark}>✳</span><span>ENTRELINHAS<small>UM LUGAR PARA SE ESCUTAR</small></span></Link>
      <div className={styles.headerRight}>{authState.type === "authenticated" && authState.user.role === "admin" && <Link to="/admin" className={styles.adminLink}>Painel administrativo</Link>}<span className={styles.syncTag}><Cloud size={14}/> Conta sincronizada</span><button className={styles.iconButton} onClick={() => void (async () => { try { await disablePush({ disableReminder: false }); } catch {} await logout(); })()} aria-label="Sair da conta"><LogOut size={17}/></button></div>
    </header>
    <section className={styles.hero}>
      <div className={styles.heroText}><span className={styles.eyebrow}>UM MOMENTO PARA VOCÊ · {dateLabel(today)}</span><h1>{firstName ? `${firstName},` : "Hoje,"}<br/><em>como foi estar</em><br/>em você?</h1><p>Nem todo sentimento precisa de uma resposta. Às vezes, só de espaço.</p><div className={styles.heroMeta}><span><span className={styles.liveDot}/> Seu ritmo, suas palavras</span><span className={styles.progressLabel}>{answeredCount} de 10 perguntas respondidas</span><span className={styles.periodBadge}><span className={styles.periodDot}/>{dayPeriod === "morning" ? "MANHÃ" : dayPeriod === "afternoon" ? "TARDE" : dayPeriod === "sunset" ? "ENTARDECER" : "NOITE"}</span></div><div className={styles.progressTrack} role="progressbar" aria-label="Progresso das perguntas respondidas" aria-valuemin={0} aria-valuemax={10} aria-valuenow={answeredCount}><i style={{ width: (answeredCount * 10) + "%" }}/></div></div>
      <div className={styles.heroImage}><img src="/_cdn/static/4100025b-1e90-4856-a06c-746f790fcbb0.png" alt="Paisagem ilustrada em tons suaves, com luz no horizonte." onError={(e) => { e.currentTarget.style.display = "none"; }}/><div><span>UM LUGAR PARA SE ESCUTAR</span><strong>Respirar também é um jeito de seguir.</strong></div></div>
    </section>
    {error && <div className={styles.alert} role="alert">{error}</div>}{notice && <div className={styles.notice} role="status"><Check size={15}/>{notice}</div>}
    <section className={styles.section}>
      <div className={styles.sectionHeading}><div><span className={styles.eyebrow}>01 — JORNADA DE HOJE</span><h2>Dez perguntas.<br/><em>Sem precisar acertar.</em></h2><span className={styles.sectionProgress}>{answeredCount}/10 respondidas · mínimo de 5 para guardar</span></div><p>Toque em qualquer parte de um card para responder. As perguntas em branco continuam sem resposta. Se quiser, deixe também algumas palavras no diário.</p></div>
      <div className={styles.questionGrid}>{questions.map((q, i) => <QuestionCard key={q.title} index={i} answered={answers[i] > 0 || unsure[i]} onOpen={() => { setActiveQuestion(i); setModal("question"); }}/>)}</div>
      <div className={styles.journalCard}><div className={styles.journalHeading}><div className={styles.journalIcon}><Bookmark size={19}/></div><div><span className={styles.eyebrow}>SEU ESPAÇO DE ESCRITA</span><h3>Se quiser, coloque em palavras.</h3><p>Este espaço fica separado dos cards das perguntas. Escreva livremente, no seu tempo; é opcional.</p></div></div><label className={styles.noteLabel} htmlFor="daily-note">Anotação do dia <small>(opcional)</small></label><textarea id="daily-note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Escreva do seu jeito, no seu tempo…" rows={4}/></div>
      {!saved && <div className={styles.saveRow}><p>{todayEntryLegacy ? "O registro anterior de hoje está protegido. A nova versão estará disponível para salvar amanhã." : complete ? `${answeredCount} de 10 respostas preenchidas. Você pode guardar agora; perguntas em branco continuarão sem resposta.` : `Para guardar seu dia, responda pelo menos 5 das 10 perguntas. Você pode deixar as outras em branco. ${answeredCount}/5 necessárias.`}</p><Button onClick={() => void save()} disabled={!complete || saving || todayEntryLegacy}>{saving ? "Guardando…" : "Guardar meu dia"} <ArrowRight size={16}/></Button></div>}
      {saved && <div className={styles.savedBanner}><Check size={18}/><div><strong>Seu registro de hoje está guardado.</strong><span>Você pode rever as respostas ou abrir seu histórico.</span></div><Button variant="outline" onClick={() => setModal("history")}>Ver histórico</Button><Button variant="ghost" onClick={() => setSaved(false)}>Editar respostas</Button></div>}
      <p className={styles.privacyNote}>Seu registro é uma ferramenta de autorreflexão, não um diagnóstico. Os dias sem resposta ficam ausentes, nunca recebem nota zero.</p>
      <section className={styles.historyChart} aria-label="Resumo automático do histórico"><span className={styles.eyebrow}>SEU PERCURSO</span><h3 style={{fontFamily:"Newsreader,serif",fontWeight:400,fontSize:"1.8rem",margin:".4rem 0"}}>Um olhar sobre seus últimos dias</h3><p>Uma visão dos registros disponíveis nos últimos 14 dias. A escala de 0 a 100 resume apenas as respostas ligadas a disposição, energia, perspectivas, enfrentamento e vínculos; não representa uma avaliação clínica. As outras respostas continuam disponíveis no histórico. Dias sem registro permanecem sem valor.</p>
        {cycleEntries.length === 0 ? <><p>Seu percurso começa quando você guardar o primeiro registro. Não há pressa: os dias sem resposta ficam em branco.</p><Button variant="outline" onClick={() => setModal("history")}>Abrir histórico <ChevronRight size={16}/></Button></> : cycleEntries.some((e) => e.resultadoWho5?.versaoQuestionario === "v2" && e.resultadoWho5?.indiceGeral !== null && e.resultadoWho5?.indiceGeral !== undefined) ? <>
          <div className={styles.chartScale}><span>100</span><span>50</span><span>0</span><small>Índice exploratório · cada coluna representa um dia</small></div><div className={styles.historyChartBars}>{Array.from({length:14},(_,i)=>{const d=new Date(today+"T12:00:00-03:00");d.setDate(d.getDate()-13+i);const key=new Intl.DateTimeFormat("en-CA",{timeZone:"America/Sao_Paulo"}).format(d);const entry=cycleEntries.find(e=>e.entryDate===key&&e.resultadoWho5?.versaoQuestionario==="v2"&&e.resultadoWho5?.indiceGeral!==null&&e.resultadoWho5?.indiceGeral!==undefined);const value=entry?.resultadoWho5?.indiceGeral;return <div className={styles.historyChartItem} key={key} title={dateLabel(key)+": "+(value==null?"sem registro":value+"/100")} aria-label={dateLabel(key)+": "+(value==null?"sem registro":value+" de 100")}><span>{value==null?"—":value}</span><div className={styles.historyChartTrack}><i style={{height:(value??0)+"%"}} /></div><small>{dateLabel(key)}</small></div>})}</div>
          {(() => { const latest=[...cycleEntries].sort((a,b)=>b.entryDate.localeCompare(a.entryDate)).find(e=>e.resultadoWho5?.versaoQuestionario==="v2"&&e.resultadoWho5?.indiceGeral!==null&&e.resultadoWho5?.indiceGeral!==undefined); if(!latest) return null; const result=latest.resultadoWho5!; const axes=[["disposicao","Disposição","Perceba como você começou ou atravessou o dia.","Reserve um instante para notar o que trouxe alívio ou pesou."],["energia","Energia","Uma leitura subjetiva do ritmo que você sentiu.","Observe se precisa de descanso, água, alimentação ou uma pausa."],["sentido","Perspectivas","Como você percebe suas expectativas para os próximos dias.","Escolha um passo pequeno e possível para amanhã."],["resiliencia","Enfrentamento","Como você percebeu lidar com pensamentos e desafios.","Divida uma dificuldade em uma ação menor ou converse com alguém de confiança."],["vinculos","Vínculos","Como você sentiu sua conexão com outras pessoas.","Se fizer sentido, mande uma mensagem a alguém com quem se sinta à vontade."]] as const; return <><p className={styles.latestScore}><strong>Registro mais recente ({dateLabel(latest.entryDate)}): {result.indiceGeral}/100</strong><span>Resumo das respostas deste dia</span></p><div className={styles.axisFeedbackList}>{axes.map(([key,label,desc,tip])=>{const value=result.eixos[key];return <section key={key}><div className={styles.axisFeedbackHeading}><strong>{label}</strong><b>{value==null?"Sem dados":value+"/100"}</b></div><div className={styles.axisTrack} role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={value??0}><i style={{width:(value??0)+"%"}}/></div><p>{desc}</p><small>{value==null?"Ainda não há respostas suficientes para observar este aspecto.":tip}</small></section>})}</div><small>{result.aviso}</small></>})()}
        </> : <p>Você já tem {cycleEntries.length} registro(s), mas ainda não há índice exploratório disponível para montar o gráfico. Continue registrando seus dias; lacunas não contam como zero.</p>}
        {cycleEntries.length > 0 && <Button variant="outline" onClick={()=>setModal("history")}>Ver todos os registros <ChevronRight size={16}/></Button>}
      </section>
    </section>
    <section className={styles.section}>
      <div className={styles.sectionHeading}><div><span className={styles.eyebrow}>02 — REFLEXÃO GUIADA</span><h2>Reconhecer.<br/><em>Compreender. Agir.</em></h2></div><p>Uma exploração opcional em três passos. Você pode pular qualquer pergunta; não há resposta certa nem interpretação automática sobre você.</p></div>
      <div className={styles.reflectionJourney}>
        <article className={styles.reflectionStep}><span className={styles.reflectionNumber}>01</span><span className={styles.eyebrow}>RECONHECER</span><h3>O que está mais presente em você?</h3><p>Escolha o que chega mais perto. Sentir mais de uma coisa ou ainda não saber também é válido.</p><div className={styles.emotionChoices}>{Object.keys(actionIdeas).map((item) => <button type="button" key={item} className={emotion === item ? styles.emotionSelected : ""} aria-pressed={emotion === item} onClick={() => { setEmotion(item); setNextAction(""); }}>{item}</button>)}</div></article>
        <article className={styles.reflectionStep}><span className={styles.reflectionNumber}>02</span><span className={styles.eyebrow}>COMPREENDER</span><h3>O que pode ter contribuído?</h3><p>Sem procurar culpados ou uma explicação perfeita, observe a situação, o pensamento e a necessidade por trás da experiência.</p><label htmlFor="reflection-situation">O que aconteceu ou ficou na sua cabeça?</label><textarea id="reflection-situation" value={reflectionSituation} onChange={(e) => setReflectionSituation(e.target.value)} rows={3} placeholder="Pode ser uma situação, uma preocupação ou algo que você ainda está tentando entender…"/><label htmlFor="reflection-thought">Do que você talvez esteja precisando agora?</label><textarea id="reflection-thought" value={reflectionThought} onChange={(e) => setReflectionThought(e.target.value)} rows={2} placeholder="Descanso, segurança, companhia, clareza, espaço… ou ainda não sei."/><Button onClick={() => void saveReflection("compreender")} disabled={savingReflection}>{savingReflection ? "Salvando…" : "Salvar compreensão"} <Bookmark size={16}/></Button></article>
        <article className={styles.reflectionStep}><span className={styles.reflectionNumber}>03</span><span className={styles.eyebrow}>ESCOLHER UMA AÇÃO</span><h3>Qual pequeno passo faria sentido?</h3><p>Não precisa resolver tudo. Escolha algo possível para hoje — ou escreva outra ideia que combine melhor com você.</p>{emotion ? <div className={styles.emotionChoices}>{actionIdeas[emotion].map((item) => <button type="button" key={item} className={nextAction === item ? styles.emotionSelected : ""} aria-pressed={nextAction === item} onClick={() => setNextAction(item)}>{item}</button>)}</div> : <p className={styles.reflectionHint}>Escolha primeiro uma emoção no passo 1 para ver sugestões relacionadas.</p>}<label htmlFor="reflection-action">Meu próximo passo (opcional)</label><textarea id="reflection-action" value={nextAction} onChange={(e) => setNextAction(e.target.value)} rows={2} placeholder="Uma ação pequena e realista…"/><p className={styles.reflectionClosing}>{emotion ? `Hoje você identificou: ${emotion.toLocaleLowerCase("pt-BR")}.` : "Você pode começar apenas observando o que sente."} O objetivo é ampliar suas possibilidades, não avaliar se você está fazendo certo.</p><Button onClick={() => void saveReflection("agir")} disabled={savingReflection}>{savingReflection ? "Salvando…" : "Salvar meu próximo passo"} <Bookmark size={16}/></Button></article>
      </div>
      <p className={styles.privacyNote}>Esta reflexão é um recurso educativo de autoconhecimento, não terapia nem diagnóstico. Se o sofrimento estiver persistente ou intenso, conversar com um profissional de saúde mental pode ajudar.</p>
      {savedReflections.length > 0 && <div className={styles.savedReflections}><span className={styles.eyebrow}>REFLEXÕES GUARDADAS NA SUA CONTA</span><p>Você pode voltar a estas palavras sempre que quiser.</p>{savedReflections.slice(0, 5).map((item) => <article key={item.entryDate}><strong>{dateLabel(item.entryDate)}{item.emotion ? ` · ${item.emotion}` : ""}</strong>{item.situation && <p><b>O que aconteceu:</b> {item.situation}</p>}{item.thought && <p><b>Do que eu precisava:</b> {item.thought}</p>}{item.nextAction && <p><b>Meu próximo passo:</b> {item.nextAction}</p>}<button type="button" onClick={() => { setEmotion(item.emotion); setReflectionSituation(item.situation); setReflectionThought(item.thought); setNextAction(item.nextAction); window.scrollTo({ top: document.querySelector(".reflectionJourney")?.getBoundingClientRect().top ? window.scrollY + (document.querySelector(".reflectionJourney")?.getBoundingClientRect().top ?? 0) - 100 : 0, behavior: "smooth" }); }}>Abrir para editar</button></article>)}</div>}
    </section>
    <section className={styles.section}>
      <div className={styles.sectionHeading}><div><span className={styles.eyebrow}>03 — FERRAMENTAS DE CUIDADO</span><h2>Um apoio para <em>o agora.</em></h2></div><p>Recursos simples para consultar quando fizer sentido para você.</p></div>
      <div className={styles.actionGrid}>
        <article className={styles.actionCard}><div className={styles.actionIcon}><CalendarDays size={22}/></div><span className={styles.eyebrow}>14 DIAS DE JORNADA</span><h3>Seu histórico</h3><p>Acompanhe seus registros sem transformar os dias em uma cobrança.</p><div className={styles.cycleProgress}><i style={{ width: Math.min(100, cycleEntries.length / 14 * 100) + "%" }}/></div><div className={styles.cycleMeta}><strong>{cycleEntries.length} de 14 dias</strong><span>com registro</span></div><Button variant="outline" onClick={() => setModal("history")}>Ver respostas anteriores <ChevronRight size={16}/></Button></article>
        <article className={styles.actionCard}><div className={styles.actionIcon}><Wind size={22}/></div><span className={styles.eyebrow}>UM INTERVALO</span><h3>Pausa de Descompressão</h3><p>Uma animação suave acompanha sua respiração. Você decide o ritmo e pode parar quando quiser.</p><div className={styles.breathPreview}><span/><span/><span/></div><Button onClick={() => { setBreathElapsed(0); setBreathRunning(false); setModal("breathing"); }}>Começar uma pausa <ChevronRight size={16}/></Button></article>
        <article className={styles.actionCard + " " + styles.supportAction}><div className={styles.actionIcon}><Heart size={22}/></div><span className={styles.eyebrow}>VOCÊ NÃO PRECISA PASSAR POR ISSO SÓ</span><h3>Precisa de apoio?</h3><p>Se estiver difícil, uma pessoa preparada pode escutar. Em emergências, procure ajuda imediata.</p><div className={styles.emergencyButtons}><a href="tel:188"><strong>CVV · 188</strong><span>Escuta emocional gratuita</span></a><a href="tel:192"><strong>SAMU · 192</strong><span>Emergência de saúde</span></a></div><a className={styles.supportLink} href="https://cvv.org.br/" target="_blank" rel="noreferrer">Acessar o site do CVV ↗</a></article>
      </div>
      
    </section>
    <section className={styles.section + " " + styles.muralSection}>
      <div className={styles.sectionHeading}><div><span className={styles.eyebrow}>04 — TRÊS CAMINHOS, UM CUIDADO</span><h2>Uma cena para <em>guardar.</em></h2></div><p>Coragem, força e sabedoria: três maneiras complementares de se escutar. A cada ciclo de 30 dias, uma nova edição convida a olhar para esses pilares por outro ângulo.</p></div>
      <div className={styles.pillarIntro}><span>EDIÇÃO {Math.floor(Math.max(0, Math.floor((new Date(today + "T12:00:00-03:00").getTime() - new Date("2026-01-01T12:00:00-03:00").getTime()) / 86400000)) / 30) + 1}</span><p>Não são metas, etapas ou medidas de valor pessoal. Você pode encontrar um pouco de cada força — ou precisar de algo diferente — em momentos distintos.</p></div>
      <div className={styles.muralGrid}>{dailyScenes.map((scene) => <MovieSceneCard key={scene.id} scene={scene} saved={favorites.includes(scene.id)} onToggle={() => setFavorites((old) => old.includes(scene.id) ? old.filter((id) => id !== scene.id) : [...old, scene.id])}/>)}</div>
      <div className={styles.savedQuotes}>{favorites.length ? <><Bookmark size={15}/><span>{favorites.length} {favorites.length === 1 ? "item guardado" : "itens guardados"} neste dispositivo.</span></> : <><Heart size={15}/><span>Guarde a reflexão que fizer sentido; seus favoritos continuam neste dispositivo.</span></>}</div>
      {legacyFavoritePositions.length > 0 && <p className={styles.privacyNote}>Seus favoritos de uma versão anterior foram mantidos. Como estavam associados à posição dos cards, não os converti automaticamente para evitar atribuir a eles uma frase diferente.</p>}
    </section>
    <footer className={styles.footer}><span className={styles.brandMark}>✳</span><p><strong>ENTRELINHAS — UM LUGAR PARA SE ESCUTAR</strong><br/>Um espaço de autorreflexão e cuidado, sem rótulos. Não substitui acompanhamento profissional.</p><small>Seus registros de bem-estar são sincronizados com sua conta.</small></footer>

    {modal && <div className={styles.modalBackdrop} role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) closeModal(); }}>
      <section ref={modalRef} className={styles.modal} role="dialog" aria-modal="true" tabIndex={-1} aria-label={modal === "question" ? "Diário de resposta" : modal === "history" ? "Seu histórico" : modal === "breathing" ? "Pausa de Descompressão" : "Precisa de apoio"}>
        <button className={styles.modalClose} onClick={closeModal} aria-label="Fechar"><X size={20}/></button>
        {modal === "question" && <><div className={styles.modalQuestionImage} style={{ backgroundImage: `linear-gradient(90deg,rgba(15,14,23,.18),rgba(15,14,23,.78)),url("${questions[activeQuestion].image}")` }}><span>PERGUNTA {activeQuestion + 1} DE 10</span></div><span className={styles.eyebrow}>{questions[activeQuestion].tag}</span><h2>{questions[activeQuestion].title}</h2><p className={styles.modalLead}>Escolha o que mais se aproxima da sua experiência. Não existe resposta certa.</p><div className={styles.answerScale}>{questions[activeQuestion].scale.map((label, i) => <button key={label} className={answers[activeQuestion] === i + 1 ? styles.answerSelected : ""} aria-pressed={answers[activeQuestion] === i + 1} onClick={() => chooseAnswer(i + 1)}><span>{i + 1}</span>{label}</button>)}</div><button className={styles.unsureButton} aria-pressed={unsure[activeQuestion]} onClick={() => chooseAnswer(0, true)}>{unsure[activeQuestion] ? "✓ " : ""}Não sei dizer</button><div className={styles.modalActions}><Button variant="outline" onClick={() => setActiveQuestion((i) => Math.max(0, i - 1))} disabled={activeQuestion === 0}>Anterior</Button><Button onClick={() => { if (activeQuestion < 9) setActiveQuestion((i) => i + 1); else { closeModal(); setNotice(complete ? "Você concluiu as perguntas. Seu dia já pode ser guardado; respostas em branco continuarão sem preenchimento." : "Você chegou ao fim das perguntas. Quando quiser, responda pelo menos cinco para guardar o dia; as demais podem ficar em branco."); } }}>{activeQuestion < 9 ? "Próxima pergunta" : "Concluir"} <ArrowRight size={16}/></Button></div></>}
        {modal === "history" && <><span className={styles.eyebrow}>SEU CAMINHO, NO SEU TEMPO</span><h2>Seu histórico</h2><p className={styles.modalLead}>Ciclo de 14 dias. Cada registro conta; dias sem resposta permanecem em branco. As leituras abaixo aparecem automaticamente e servem para reflexão pessoal — não são diagnóstico nem nota sobre você.</p><div className={styles.historyDays}>{Array.from({ length: 14 }, (_, i) => { const d = new Date(today + "T12:00:00-03:00"); d.setDate(d.getDate() - 13 + i); const key = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(d); const entry = cycleEntries.find((e) => e.entryDate === key); return <div key={key} className={styles.historyDay}><span>{dateLabel(key)}</span><strong className={entry ? styles.historyHasEntry : ""}>{entry ? <Check size={16}/> : "—"}</strong><small>{entry ? "Registrado" : "Sem registro"}</small></div>; })}</div>{cycleEntries.some((e) => e.resultadoWho5?.versaoQuestionario === "v2" && e.resultadoWho5?.indiceGeral !== null && e.resultadoWho5?.indiceGeral !== undefined) && <section className={styles.historyChart}><strong>Seu percurso ao longo dos dias</strong><p>Índice exploratório de 0 a 100. Observe tendências, não um resultado isolado.</p><div className={styles.historyChartBars}>{[...cycleEntries].filter((entry) => entry.resultadoWho5?.versaoQuestionario === "v2").sort((a,b) => a.entryDate.localeCompare(b.entryDate)).map((entry) => { const value = entry.resultadoWho5?.indiceGeral; return <div className={styles.historyChartItem} key={entry.id} title={`${dateLabel(entry.entryDate)}: ${value ?? "sem índice"}`}><span>{value === null || value === undefined ? "—" : value}</span><div className={styles.historyChartTrack}><i style={{height: `${value ?? 0}%`}} /></div><small>{dateLabel(entry.entryDate)}</small></div>; })}</div></section>}<div className={styles.historyRecords}>{cycleEntries.length ? [...cycleEntries].sort((a,b) => b.entryDate.localeCompare(a.entryDate)).map((entry) => { const exploracao = entry.resultadoWho5; const eixoFeedback = ([ ["disposicao", "Disposição", "Como você tem se sentido ao começar ou atravessar o dia.", "Reserve alguns minutos para perceber o que trouxe alívio ou tornou o dia mais pesado."], ["energia", "Energia", "Uma leitura subjetiva do ritmo e da energia relatados.", "Se puder, faça uma pausa breve e observe necessidades básicas como descanso, alimentação e água."], ["sentido", "Perspectivas", "Como você percebe suas expectativas para os próximos dias.", "Escolha um passo pequeno e possível para amanhã, sem exigir resolver tudo de uma vez."], ["resiliencia", "Enfrentamento", "Um retrato de como você percebeu lidar com pensamentos e desafios.", "Tente dividir uma dificuldade em uma ação menor ou conversar com alguém de confiança."], ["vinculos", "Vínculos", "Como você percebeu sua conexão com outras pessoas.", "Se fizer sentido, envie uma mensagem simples a alguém com quem se sinta à vontade."] ] as const); return <article key={entry.id}><div><strong>{dateLabel(entry.entryDate)}</strong><small>{entry.dailyAnswers.filter((v) => v > 0).length}/10 respostas com escala</small></div><p>{entry.reflectionNote || "Nenhuma anotação escrita neste dia."}</p><div className={styles.exploratoryPanel}><strong>Índice exploratório de bem-estar: {!exploracao || exploracao.indiceGeral === null ? "Ainda sem respostas válidas" : `${exploracao.indiceGeral}/100`}</strong><small>{exploracao?.aviso ?? "Este registro ainda não tem uma leitura exploratória disponível."}</small>{exploracao && exploracao.versaoQuestionario !== "v2" && <small>Leitura calculada pela metodologia anterior; não deve ser comparada diretamente com os índices da versão atual.</small>}<div className={styles.axisFeedbackList}>{eixoFeedback.map(([key, label, explanation, tip]) => { const value = exploracao?.eixos[key]; return <section key={key}><div className={styles.axisFeedbackHeading}><strong>{label}</strong><b>{value === null || value === undefined ? "Sem dados" : `${value}/100`}</b></div><div className={styles.axisTrack}><i style={{width: `${value ?? 0}%`}} /></div><p>{explanation}</p><small>{value === null || value === undefined ? "Não há resposta suficiente neste eixo para uma leitura." : value < 40 ? `Uma sugestão gentil: ${tip}` : value < 70 ? `Para explorar esse aspecto: ${tip}` : `Uma ideia para cuidar do que está presente: ${tip}`}</small></section>; })}</div><small>Calculado em: {exploracao?.dataCalculo ? new Date(exploracao.dataCalculo).toLocaleString("pt-BR") : "—"} · {exploracao?.versaoMapa ?? "mapeamento não identificado"}</small></div><details><summary>Ver respostas deste dia</summary><ol>{(exploracao?.questionSnapshot ?? (exploracao?.versaoQuestionario === "v2" ? questions : legacyQuestions)).map((question, index) => <li key={question.title}><strong>{question.title}</strong><span>{entry.dailyAnswers[index] > 0 ? `${entry.dailyAnswers[index]} — ${question.scale[entry.dailyAnswers[index] - 1]}` : "Sem resposta / não soube dizer"}</span></li>)}</ol></details></article>; }) : <p>Ainda não há registros neste ciclo. Quando você guardar seu dia, ele aparecerá aqui.</p>}</div><Button variant="outline" onClick={() => void clearEntries()}>Apagar meus registros</Button></>}
        {modal === "breathing" && <><span className={styles.eyebrow}>UM INTERVALO PARA VOCÊ</span><h2>Pausa de Descompressão</h2><p className={styles.modalLead}>Acompanhe o círculo sem forçar a respiração. Se preferir, respire naturalmente.</p><div className={styles.durationChoices}>{[{label:"1 min",seconds:60},{label:"2 min",seconds:120},{label:"5 min",seconds:300}].map((o) => <button key={o.seconds} disabled={breathRunning} className={breathDuration === o.seconds ? styles.durationActive : ""} onClick={() => { setBreathDuration(o.seconds); setBreathElapsed(0); }}>{o.label}</button>)}</div><div className={styles.breathingStage}><div className={styles.breathCircle} data-running={breathRunning}><span>{breathElapsed >= breathDuration ? "Pausa concluída" : breathRunning ? breathPhase : "No seu ritmo"}</span></div><strong>{String(Math.floor(breathRemaining / 60)).padStart(2,"0")}:{String(breathRemaining % 60).padStart(2,"0")}</strong><p>{breathElapsed >= breathDuration ? "Obrigado por reservar esse momento." : "Não precisa prender o ar. Pare quando quiser."}</p></div><div className={styles.modalActions}><Button variant="outline" onClick={() => { setBreathRunning(false); setBreathElapsed(0); }}><RotateCcw size={15}/> Reiniciar</Button><Button onClick={() => { if (breathElapsed >= breathDuration) setBreathElapsed(0); setBreathRunning((v) => !v); }}>{breathRunning ? <><Pause size={15}/> Pausar</> : <><Play size={15}/> {breathElapsed ? "Retomar" : "Começar"}</>}</Button></div></>}
        {modal === "support" && <><span className={styles.eyebrow}>APOIO E SEGURANÇA</span><h2>Você merece apoio.</h2><p className={styles.modalLead}>Converse com alguém de confiança. Se houver perigo imediato ou uma emergência de saúde, procure atendimento agora.</p><div className={styles.emergencyButtons}><a href="tel:188"><strong>CVV · 188</strong><span>Escuta emocional gratuita, 24 horas</span></a><a href="tel:192"><strong>SAMU · 192</strong><span>Emergência de saúde</span></a></div></>}
      </section>
    </div>}
  </main>;
}

export default function HomePage() { return <UserRoute><EntrelinhasApp /></UserRoute>; }
