import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Bookmark, CalendarDays, Check, ChevronRight, Cloud, Heart, LogOut, MoonStar, Pause, Play, RotateCcw, Wind, X } from "lucide-react";
import { Button } from "../components/Button";
import { UserRoute } from "../components/ProtectedRoute";
import { useAuth } from "../helpers/useAuth";
import { disablePush } from "../helpers/pushClient";
import { getWellbeingEntries, Entry } from "../endpoints/wellbeing_entries_GET.schema";
import { postWellbeingEntry } from "../endpoints/wellbeing_entries_POST.schema";
   10	import { postWellbeingClear } from "../endpoints/wellbeing_clear_POST.schema";
   11	import { getBreathingFeature } from "../endpoints/breathing_feature_GET.schema";
   12	import { getWellbeingReflections, SavedReflection } from "../endpoints/wellbeing_reflections_GET.schema";
   13	import { postWellbeingReflection } from "../endpoints/wellbeing_reflections_POST.schema";
   14	import styles from "./_index.module.css";
   15	
   16	const questions = [
   17	  { title: "Como você se sentiu ao começar o dia?", tag: "COMEÇO DO DIA", image: "/_cdn/static/dfea85e3-f51e-4696-9dea-bede7bf003c8.png", scale: ["Muito mal", "Mal", "Nem bem, nem mal", "Bem", "Muito bem"] },
   18	  { title: "Quanto você percebeu pequenos momentos ou detalhes ao longo do dia?", tag: "PEQUENOS DETALHES", image: "/_cdn/static/14c6929e-918f-47e7-8b96-a86333066021.png", scale: ["Em nenhum momento", "Raramente", "Em poucos momentos", "Em muitos momentos", "Ao longo de boa parte do dia"] },
   19	  { title: "Como foi lidar com seus pensamentos hoje?", tag: "MUNDO INTERIOR", image: "/_cdn/static/d6c4a1e0-807b-4b5d-aaf0-480c747a67a0.png", scale: ["Muito difícil", "Difícil", "Às vezes difícil, às vezes tranquilo", "Tranquilo", "Muito tranquilo"] },
   20	  { title: "Quando surgiram desafios, como você conseguiu lidar com eles?", tag: "ENFRENTAMENTO", image: "/_cdn/static/0c26faa9-d31e-4bf3-be33-9d0fb58c0a26.png", scale: ["Não consegui lidar", "Tive muita dificuldade", "Consegui lidar em parte", "Consegui lidar bem", "Lidei com tranquilidade"] },
   21	  { title: "Com que frequência algo fez bem a você hoje?", tag: "UM RESPIRO BOM", image: "/_cdn/static/2c57513d-04d9-4c8e-89ee-bc898abbb972.png", scale: ["Em nenhum momento", "Raramente", "Em alguns momentos", "Muitas vezes", "Ao longo de boa parte do dia"] },
   22	  { title: "Como foi sua energia ao longo do dia?", tag: "RITMO E ENERGIA", image: "/_cdn/static/292a9496-8a3d-4ec4-8f99-c555f80944c8.png", scale: ["Muito baixa", "Baixa", "Moderada", "Boa", "Muito boa"] },
   23	  { title: "Quanto seu dia correspondeu ao que você gostaria?", tag: "OLHAR COM GENTILEZA", image: "/_cdn/static/5b683220-ee98-44b6-812d-7a514bfefff7.png", scale: ["Nada", "Pouco", "Em parte", "Bastante", "Quase totalmente"] },
   24	  { title: "Como se sentiu nas suas relações hoje?", tag: "CONEXÃO", image: "/_cdn/static/26bc07c7-223b-4687-ad2e-36465f86beae.png", scale: ["Desconectado(a)", "Pouco conectado(a)", "Nem conectado(a), nem desconectado(a)", "Conectado(a)", "Muito conectado(a)"] },
   25	  { title: "Quanto de esperança ou expectativa positiva você sente em relação aos próximos dias?", tag: "ESPERANÇA", image: "/_cdn/static/9d17850e-1bf5-45b5-a450-439b149099bd.png", scale: ["Nenhuma", "Pouca", "Alguma", "Bastante", "Muita"] },
   26	  { title: "Como você avalia seu bem-estar hoje?", tag: "RETRATO DO DIA", image: "/_cdn/static/4ea3d67d-b9ca-4b61-acb1-f607b735c131.png", scale: ["Muito ruim", "Ruim", "Nem bom, nem ruim", "Bom", "Muito bom"] },
   27	];
   28	const legacyQuestions = [
   29	  { title: "Como você acordou e se sentiu hoje?", scale: ["Muito difícil", "Um pouco difícil", "Mais ou menos", "Bem", "Muito bem"] },
   30	  { title: "O que mais chamou sua atenção hoje?", scale: ["Nada em especial", "Pouca coisa", "Alguns detalhes", "Várias coisas", "Muita coisa"] },
   31	  { title: "Como foi lidar com seus pensamentos hoje?", scale: ["Muito difícil", "Difícil", "Alternando", "Tranquilo", "Muito tranquilo"] },
   32	  { title: "Quais foram seus maiores desafios hoje?", scale: ["Muito difíceis", "Difíceis", "Um pouco de cada", "Consegui lidar", "Lidei bem"] },
   33	  { title: "O que te fez se sentir bem hoje?", scale: ["Nada em especial", "Quase nada", "Um instante", "Alguns momentos", "Vários momentos"] },
   34	  { title: "Como foi sua energia ao longo do dia?", scale: ["Muito baixa", "Baixa", "Mediana", "Boa", "Muito boa"] },
   35	  { title: "O que você gostaria de ter vivido diferente hoje?", scale: ["Muita coisa", "Algumas coisas", "Ainda não sei", "Poucas coisas", "Nada em especial"] },
   36	  { title: "Como se sentiu nas suas relações hoje?", scale: ["Desconectado(a)", "Pouco conectado(a)", "Entre os dois", "Conectado(a)", "Muito conectado(a)"] },
   37	  { title: "O que você ainda quer para os próximos dias?", scale: ["Ainda não sei", "Descanso", "Um pouco de leveza", "Novas possibilidades", "Algo importante"] },
   38	  { title: "Como está o seu bem-estar hoje?", scale: ["Muito delicado", "Um pouco delicado", "Variável", "Bem", "Muito bem"] },
   39	];
   40	const scenes = [
   41	  {
   42	    id: "coragem", emotion: "CORAGEM", title: "Dar um passo sem ter todas as respostas",
   43	    quote: "Coragem não é ausência de medo. Às vezes, é apenas escolher o próximo passo possível.",
   44	    reflection: "Pense em algo que você vem adiando ou atravessando. Qual seria o menor gesto honesto que respeita seus limites hoje?",
   45	    image: "/_cdn/static/ac3a0c6e-909e-441e-9050-592d531498e3.png",
   46	    cycles: [
   47	      ["Você não precisa enxergar o caminho inteiro para reconhecer o passo que está ao seu alcance.", "Que incerteza merece ser acolhida antes de você decidir o que fazer?"],
   48	      ["Pedir ajuda também pode ser um gesto de coragem.", "Em que parte da caminhada seria possível dividir o peso com alguém?"],
   49	      ["Há coragem em mudar de rota quando o caminho deixou de fazer sentido.", "O que você pode rever sem transformar a mudança em fracasso?"]
   50	    ]
   51	  },
   52	  {
   53	    id: "forca", emotion: "FORÇA", title: "Reconhecer o que ajuda a permanecer",
   54	    quote: "Força não é suportar tudo. É perceber o que sustenta você — e o que já precisa de cuidado.",
   55	    reflection: "Observe pessoas, hábitos, lugares e pausas que oferecem apoio. O que pode ser aproximado da sua rotina, mesmo em pequena medida?",
   56	    image: "/_cdn/static/8c3df4b7-dc87-4f6a-a755-2d5d948ee330.png",
   57	    cycles: [
   58	      ["Descanso, vínculo e cuidado também são formas de força.", "O que tem sustentado você e merece receber mais espaço?"],
   59	      ["Você não precisa transformar todo cansaço em prova de resistência.", "Que limite seria cuidadoso reconhecer neste momento?"],
   60	      ["Às vezes, continuar é aceitar apoio e reorganizar o peso.", "Quem ou o que poderia tornar esta semana um pouco menos pesada?"]
   61	    ]
   62	  },
   63	  {
   64	    id: "sabedoria", emotion: "SABEDORIA", title: "Escutar antes de escolher",
   65	    quote: "Sabedoria não é saber tudo. É criar espaço para compreender melhor o que importa.",
   66	    reflection: "Antes de buscar uma resposta definitiva, tente distinguir o que você sente, o que sabe e o que ainda precisa descobrir.",
   67	    image: "/_cdn/static/0ebf97a5-8421-427f-9fc6-2b8292f7a156.png",
   68	    cycles: [
   69	      ["Nem toda pergunta precisa de uma resposta imediata.", "O que fica mais claro quando você se permite observar sem pressa?"],
   70	      ["Compreender seus limites também orienta escolhas.", "Que decisão pode esperar até você ter mais clareza ou apoio?"],
   71	      ["Aprender com o caminho não exige apagar o que foi difícil.", "Que experiência recente trouxe uma informação importante sobre suas necessidades?"]
   72	    ]
   73	  }
   74	];
   75	const getDayPeriod = (date = new Date()) => {
   76	  const parts = new Intl.DateTimeFormat("en-US", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(date);
   77	  const hour = Number(parts.find((part) => part.type === "hour")?.value ?? 0);
   78	  const minute = Number(parts.find((part) => part.type === "minute")?.value ?? 0);
   79	  const time = hour * 60 + minute;
   80	  return time >= 360 && time < 720 ? "morning" : time >= 720 && time < 1020 ? "afternoon" : time >= 1020 && time < 1200 ? "sunset" : "night";
   81	};
   82	const localDate = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
   83	const dateLabel = (date: string) => new Date(date + "T12:00:00-03:00").toLocaleDateString("pt-BR", { day: "numeric", month: "short", timeZone: "America/Sao_Paulo" });
   84	type ModalKind = "question" | "history" | "breathing" | "support" | null;
   85	
   86	function QuestionCard({ index, answered, onOpen }: { index: number; answered: boolean; onOpen: () => void }) {
   87	  const q = questions[index];
   88	  return <button type="button" className={styles.questionCard} onClick={onOpen} aria-label={`Pergunta ${index + 1}: ${q.title}. ${answered ? "Respondida. Abrir para editar." : "Toque para responder."}`} style={{ backgroundImage: `linear-gradient(180deg,rgba(15,14,23,.18),rgba(15,14,23,.92)),url("${q.image}")` }}>
   89	    <div className={styles.questionTop}><span className={styles.questionNumber}>{String(index + 1).padStart(2, "0")}</span>{answered && <span className={styles.answered}><Check size={13}/> Respondida</span>}</div>
   90	    <div className={styles.questionBottom}><span className={styles.eyebrow}>{q.tag}</span><h3>{q.title}</h3><span className={styles.arrowButton} aria-hidden="true"><ArrowRight size={19}/></span></div>
   91	  </button>;
   92	}
   93	
   94	function MovieSceneCard({ scene, saved, onToggle }: { scene: { id: string; emotion: string; title: string; quote: string; reflection: string; image: string }; saved: boolean; onToggle: () => void }) {
   95	  return <article className={styles.sceneCard} style={{ backgroundImage: `linear-gradient(180deg,rgba(0,0,0,.08),rgba(0,0,0,.88)),url("${scene.image}")` }}>
   96	    <span className={styles.sceneEmotion}>{scene.emotion}</span>
   97	    <div className={styles.sceneContent}><h3>{scene.title}</h3><p>{scene.quote}</p><div className={styles.sceneReflection}><span>PARA LEVAR COM VOCÊ</span>{scene.reflection}</div>
   98	    <button className={styles.saveScene} onClick={onToggle} aria-pressed={saved} aria-label={saved ? "Remover dos guardados" : "Guardar reflexão"}><Bookmark size={16} fill={saved ? "currentColor" : "none"}/><span>{saved ? "Guardado" : "Guardar"}</span></button></div>
   99	  </article>;
  100	}
  101	
  102	function EntrelinhasApp() {
  103	  const { authState, logout } = useAuth();
  104	  const [answers, setAnswers] = useState<number[]>(Array(10).fill(0));
  105	  const [unsure, setUnsure] = useState<boolean[]>(Array(10).fill(false));
  106	  const [note, setNote] = useState("");
  107	  const [emotion, setEmotion] = useState("");
  108	  const [reflectionSituation, setReflectionSituation] = useState("");
  109	  const [reflectionThought, setReflectionThought] = useState("");
  110	  const [nextAction, setNextAction] = useState("");
  111	  const [savedReflections, setSavedReflections] = useState<SavedReflection[]>([]);
  112	  const [savingReflection, setSavingReflection] = useState(false);
  113	  const [entries, setEntries] = useState<Entry[]>([]);
  114	  const [loading, setLoading] = useState(true);
  115	  const [saving, setSaving] = useState(false);
  116	  const [saved, setSaved] = useState(false);
  117	  const [error, setError] = useState("");
  118	  const [notice, setNotice] = useState("");
  119	  const [modal, setModal] = useState<ModalKind>(null);
  120	  const [activeQuestion, setActiveQuestion] = useState(0);
  121	  const [breathDuration, setBreathDuration] = useState(60);
  122	  const [breathElapsed, setBreathElapsed] = useState(0);
  123	  const [breathRunning, setBreathRunning] = useState(false);
  124	  const [favorites, setFavorites] = useState<string[]>([]);
  125	  const [legacyFavoritePositions, setLegacyFavoritePositions] = useState<number[]>([]);
  126	  const [favoritesLoaded, setFavoritesLoaded] = useState(false);
  127	  const [dayPeriod, setDayPeriod] = useState(getDayPeriod);
  128	  const [today, setToday] = useState(localDate);
  129	  const modalRef = useRef<HTMLElement | null>(null);
  130	  const dailyScenes = useMemo(() => {
  131	    const epoch = new Date("2026-01-01T12:00:00-03:00").getTime();
  132	    const elapsedDays = Math.max(0, Math.floor((new Date(today + "T12:00:00-03:00").getTime() - epoch) / 86400000));
  133	    const cycle = Math.floor(elapsedDays / 30);
  134	    const edition = cycle % 3;
  135	    return scenes.map((scene) => ({ ...scene, id: `${scene.id}-ciclo-${cycle + 1}`, quote: scene.cycles[edition][0], reflection: scene.cycles[edition][1] }));
  136	  }, [today]);
  137	  const firstName = authState.type === "authenticated" ? authState.user.displayName.trim().split(/\s+/)[0] : "";
  138	  const answeredCount = answers.filter((v, i) => v > 0 || unsure[i]).length;
  139	  const complete = answeredCount >= 5;
  140	  const todayEntry = entries.find((entry) => entry.entryDate === today);
  141	  const todayEntryLegacy = Boolean(todayEntry && todayEntry.resultadoWho5?.versaoQuestionario !== "v2");
  142	  const cycleEntries = useMemo(() => {
  143	    const start = new Date(today + "T12:00:00-03:00"); start.setDate(start.getDate() - 13);
  144	    const startKey = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(start);
  145	    return entries.filter((entry) => entry.entryDate >= startKey && entry.entryDate <= today);
  146	  }, [entries, today]);
  147	  const breathRemaining = Math.max(0, breathDuration - breathElapsed);
  148	  const breathPhase = breathElapsed % 12 < 4 ? "Inspire suavemente" : breathElapsed % 12 < 5 ? "Faça uma pausa" : "Expire devagar";
  149	  const actionIdeas: Record<string, string[]> = {
  150	    "Tristeza": ["Falar com alguém de confiança", "Fazer algo simples que costuma me acolher", "Permitir um descanso sem me cobrar"],
  151	    "Ansiedade ou preocupação": ["Anotar o que está sob meu controle", "Dividir uma preocupação em um passo pequeno", "Fazer uma pausa e respirar naturalmente"],
  152	    "Frustração": ["Rever o que era realisticamente possível hoje", "Escolher uma próxima ação pequena", "Reconhecer algo que consegui fazer"],
  153	    "Irritação": ["Fazer uma pausa antes de responder", "Identificar qual limite ou necessidade foi afetado", "Retomar a conversa quando estiver mais disponível"],
  154	    "Solidão": ["Enviar uma mensagem simples a alguém", "Buscar um espaço seguro de convivência", "Pensar em quem me faz sentir acolhido"],
  155	    "Cansaço ou sobrecarga": ["Adiar uma tarefa que pode esperar", "Atender uma necessidade básica e descansar", "Pedir ajuda com uma coisa específica"],
  156	    "Alegria ou tranquilidade": ["Guardar o que contribuiu para esse momento", "Compartilhar algo bom com alguém", "Reservar espaço para repetir algo que me fez bem"],
  157	    "Uma mistura / ainda não sei": ["Dar nome a uma sensação no corpo", "Escrever livremente por dois minutos", "Escolher uma pausa sem precisar explicar tudo"],
  158	  };
  159	
  160	  useEffect(() => {
  161	    const refreshClock = () => {
  162	      if (document.visibilityState === "hidden") return;
  163	      setDayPeriod(getDayPeriod());
  164	      setToday(localDate());
  165	    };
  166	    const timer = window.setInterval(refreshClock, 60_000);
  167	    document.addEventListener("visibilitychange", refreshClock);
  168	    window.addEventListener("focus", refreshClock);
  169	    return () => {
  170	      window.clearInterval(timer);
  171	      document.removeEventListener("visibilitychange", refreshClock);
  172	      window.removeEventListener("focus", refreshClock);
  173	    };
  174	  }, []);
  175	
  176	  useEffect(() => {
  177	    try {
  178	      const raw = localStorage.getItem("entrelinhas-ui-v1");
  179	      if (raw) {
  180	        const data = JSON.parse(raw) as { date?: string; answers?: number[]; unsure?: boolean[]; note?: string; favorites?: Array<string | number> };
  181	        if (data.date === today) { if (data.answers?.length === 10) setAnswers(data.answers); if (data.unsure?.length === 10) setUnsure(data.unsure); setNote(data.note ?? ""); }
  182	        // Favoritos novos usam IDs estáveis. Índices antigos são ignorados porque
  183	        // não permitem identificar com segurança qual frase foi guardada em outro dia.
  184	        setFavorites(Array.isArray(data.favorites) ? data.favorites.filter((value): value is string => typeof value === "string") : []);
  185	        setLegacyFavoritePositions(Array.isArray(data.favorites) ? data.favorites.filter((value): value is number => typeof value === "number") : []);
  186	      }
  187	    } catch {}
  188	    setFavoritesLoaded(true);
  189	    getWellbeingEntries().then((result) => {
  190	      setEntries(result.entries);
  191	      const entry = result.entries.find((item) => item.entryDate === today);
  192	      if (entry?.resultadoWho5?.versaoQuestionario === "v2") { setAnswers(entry.dailyAnswers); setUnsure(entry.dailyAnswers.map((v) => v === 0)); setNote(entry.reflectionNote); setSaved(true); }
  193	      else if (entry) setNotice("Seu registro de hoje foi feito em uma versão anterior das perguntas e foi preservado. A nova jornada poderá ser registrada sem substituir esse conteúdo a partir de amanhã.");
  194	    }).catch((err) => setError(err instanceof Error ? err.message : "Não foi possível carregar seus registros."))
  195	      .finally(() => setLoading(false));
  196	    getWellbeingReflections().then((result) => {
  197	      setSavedReflections(result.reflections);
  198	      const reflection = result.reflections.find((item) => item.entryDate === today);
  199	      if (reflection) { setEmotion(reflection.emotion); setReflectionSituation(reflection.situation); setReflectionThought(reflection.thought); setNextAction(reflection.nextAction); }
  200	    }).catch(() => {});
  201	    getBreathingFeature().catch(() => ({ enabled: true })).then((result) => { if (result.enabled) setNotice(""); });
  202	  }, [today]);
  203	
  204	  useEffect(() => {
  205	    if (!favoritesLoaded) return;
  206	    try { localStorage.setItem("entrelinhas-ui-v1", JSON.stringify({ date: today, answers, unsure, note, favorites, legacyFavoritePositions })); } catch {}
  207	  }, [favoritesLoaded, today, answers, unsure, note, favorites, legacyFavoritePositions]);
  208	
  209	  useEffect(() => {
  210	    if (!breathRunning) return;
  211	    const timer = window.setInterval(() => setBreathElapsed((n) => Math.min(breathDuration, n + 1)), 1000);
  212	    return () => window.clearInterval(timer);
  213	  }, [breathRunning, breathDuration]);
  214	  useEffect(() => { if (breathElapsed >= breathDuration && breathRunning) setBreathRunning(false); }, [breathElapsed, breathDuration, breathRunning]);
  215	
  216	  useEffect(() => {
  217	    if (!modal) return;
  218	    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  219	    const previousOverflow = document.body.style.overflow;
  220	    document.body.style.overflow = "hidden";
  221	    modalRef.current?.querySelector<HTMLElement>(".modalClose")?.focus();
  222	
  223	    const handleDialogKeys = (event: KeyboardEvent) => {
  224	      if (event.key === "Escape") {
  225	        event.preventDefault();
  226	        setModal(null);
  227	        setBreathRunning(false);
  228	        return;
  229	      }
  230	      if (event.key !== "Tab") return;
  231	      const focusable = modalRef.current?.querySelectorAll<HTMLElement>(
  232	        'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
  233	      );
  234	      if (!focusable?.length) return;
  235	      const first = focusable[0];
  236	      const last = focusable[focusable.length - 1];
  237	      if (event.shiftKey && document.activeElement === first) {
  238	        event.preventDefault();
  239	        last.focus();
  240	      } else if (!event.shiftKey && document.activeElement === last) {
  241	        event.preventDefault();
  242	        first.focus();
  243	      }
  244	    };
  245	    document.addEventListener("keydown", handleDialogKeys);
  246	    return () => {
  247	      document.removeEventListener("keydown", handleDialogKeys);
  248	      document.body.style.overflow = previousOverflow;
  249	      previouslyFocused?.focus();
  250	    };
  251	  }, [modal]);
  252	
  253	  const save = async () => {
  254	    if (!complete || todayEntryLegacy) return;
  255	    setSaving(true); setError(""); setNotice("");
  256	    try {
  257	      await postWellbeingEntry({ entryDate: today, dailyAnswers: answers.map((v, i) => unsure[i] ? 0 : v), reflectionNote: note.trim(), who5Answers: null, questionSnapshot: questions.map(({ title, scale }) => ({ title, scale })) });
  258	      const result = await getWellbeingEntries(); setEntries(result.entries); setSaved(true); setNotice("Seu registro foi guardado e sincronizado com sua conta.");
  259	    } catch (err) { setError(err instanceof Error ? err.message : "Não foi possível salvar o registro."); }
  260	    finally { setSaving(false); }
  261	  };
  262	  const saveReflection = async (section: "compreender" | "agir") => {
  263	    setSavingReflection(true); setError(""); setNotice("");
  264	    try {
  265	      await postWellbeingReflection({ entryDate: today, section, emotion, situation: reflectionSituation.trim(), thought: reflectionThought.trim(), nextAction: nextAction.trim() });
  266	      const result = await getWellbeingReflections();
  267	      setSavedReflections(result.reflections);
  268	      setNotice(section === "compreender"
  269	        ? "Sua reflexão de Compreender foi salva na sua conta."
  270	        : "Seu próximo passo foi salvo na sua conta.");
  271	    } catch (err) { setError(err instanceof Error ? err.message : "Não foi possível salvar sua reflexão."); }
  272	    finally { setSavingReflection(false); }
  273	  };
  274	  const chooseAnswer = (value: number, isUnsure = false) => {
  275	    setAnswers((old) => old.map((v, i) => i === activeQuestion ? (isUnsure ? 0 : value) : v));
  276	    setUnsure((old) => old.map((v, i) => i === activeQuestion ? isUnsure : v));
  277	  };
  278	  const closeModal = () => { setModal(null); setBreathRunning(false); };
  279	  const clearEntries = async () => {
  280	    if (!confirm("Apagar permanentemente todos os seus registros sincronizados com esta conta? Esta ação não pode ser desfeita.")) return;
  281	    try { await postWellbeingClear(); setEntries([]); setAnswers(Array(10).fill(0)); setUnsure(Array(10).fill(false)); setNote(""); setSaved(false); setNotice("Seus registros foram apagados da conta."); }
  282	    catch (err) { setError(err instanceof Error ? err.message : "Não foi possível apagar os registros."); }
  283	  };
  284	
  285	  if (loading) return <main className={`${styles.app} ${styles[dayPeriod]}`}><div className={styles.loading}><MoonStar size={26}/><p>Preparando seu espaço...</p></div></main>;
  286	  return <main className={`${styles.app} ${styles[dayPeriod]}`} data-period={dayPeriod}>
  287	    <header className={styles.header}>
  288	      <Link to="/" className={styles.brand}><span className={styles.brandMark}>✳</span><span>ENTRELINHAS<small>UM LUGAR PARA SE ESCUTAR</small></span></Link>
  289	      <div className={styles.headerRight}>{authState.type === "authenticated" && authState.user.role === "admin" && <Link to="/admin" className={styles.adminLink}>Painel administrativo</Link>}<span className={styles.syncTag}><Cloud size={14}/> Conta sincronizada</span><button className={styles.iconButton} onClick={() => void (async () => { try { await disablePush({ disableReminder: false }); } catch {} await logout(); })()} aria-label="Sair da conta"><LogOut size={17}/></button></div>
  290	    </header>
  291	    <section className={styles.hero}>
  292	      <div className={styles.heroText}><span className={styles.eyebrow}>UM MOMENTO PARA VOCÊ · {dateLabel(today)}</span><h1>{firstName ? `${firstName},` : "Hoje,"}<br/><em>como foi estar</em><br/>em você?</h1><p>Nem todo sentimento precisa de uma resposta. Às vezes, só de espaço.</p><div className={styles.heroMeta}><span><span className={styles.liveDot}/> Seu ritmo, suas palavras</span><span className={styles.progressLabel}>{answeredCount} de 10 perguntas respondidas</span><span className={styles.periodBadge}><span className={styles.periodDot}/>{dayPeriod === "morning" ? "MANHÃ" : dayPeriod === "afternoon" ? "TARDE" : dayPeriod === "sunset" ? "ENTARDECER" : "NOITE"}</span></div><div className={styles.progressTrack} role="progressbar" aria-label="Progresso das perguntas respondidas" aria-valuemin={0} aria-valuemax={10} aria-valuenow={answeredCount}><i style={{ width: (answeredCount * 10) + "%" }}/></div></div>
  293	      <div className={styles.heroImage}><img src="/_cdn/static/4100025b-1e90-4856-a06c-746f790fcbb0.png" alt="Paisagem ilustrada em tons suaves, com luz no horizonte." onError={(e) => { e.currentTarget.style.display = "none"; }}/><div><span>UM LUGAR PARA SE ESCUTAR</span><strong>Respirar também é um jeito de seguir.</strong></div></div>
  294	    </section>
  295	    {error && <div className={styles.alert} role="alert">{error}</div>}{notice && <div className={styles.notice} role="status"><Check size={15}/>{notice}</div>}
  296	    <section className={styles.section}>
  297	      <div className={styles.sectionHeading}><div><span className={styles.eyebrow}>01 — JORNADA DE HOJE</span><h2>Dez perguntas.<br/><em>Sem precisar acertar.</em></h2><span className={styles.sectionProgress}>{answeredCount}/10 respondidas · mínimo de 5 para guardar</span></div><p>Toque em qualquer parte de um card para responder. As perguntas em branco continuam sem resposta. Se quiser, deixe também algumas palavras no diário.</p></div>
  298	      <div className={styles.questionGrid}>{questions.map((q, i) => <QuestionCard key={q.title} index={i} answered={answers[i] > 0 || unsure[i]} onOpen={() => { setActiveQuestion(i); setModal("question"); }}/>)}</div>
  299	      <div className={styles.journalCard}><div className={styles.journalHeading}><div className={styles.journalIcon}><Bookmark size={19}/></div><div><span className={styles.eyebrow}>SEU ESPAÇO DE ESCRITA</span><h3>Se quiser, coloque em palavras.</h3><p>Este espaço fica separado dos cards das perguntas. Escreva livremente, no seu tempo; é opcional.</p></div></div><label className={styles.noteLabel} htmlFor="daily-note">Anotação do dia <small>(opcional)</small></label><textarea id="daily-note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Escreva do seu jeito, no seu tempo…" rows={4}/></div>
  300	      {!saved && <div className={styles.saveRow}><p>{todayEntryLegacy ? "O registro anterior de hoje está protegido. A nova versão estará disponível para salvar amanhã." : complete ? `${answeredCount} de 10 respostas preenchidas. Você pode guardar agora; perguntas em branco continuarão sem resposta.` : `Para guardar seu dia, responda pelo menos 5 das 10 perguntas. Você pode deixar as outras em branco. ${answeredCount}/5 necessárias.`}</p><Button onClick={() => void save()} disabled={!complete || saving || todayEntryLegacy}>{saving ? "Guardando…" : "Guardar meu dia"} <ArrowRight size={16}/></Button></div>}
  301	      {saved && <div className={styles.savedBanner}><Check size={18}/><div><strong>Seu registro de hoje está guardado.</strong><span>Você pode rever as respostas ou abrir seu histórico.</span></div><Button variant="outline" onClick={() => setModal("history")}>Ver histórico</Button><Button variant="ghost" onClick={() => setSaved(false)}>Editar respostas</Button></div>}
  302	      <p className={styles.privacyNote}>Seu registro é uma ferramenta de autorreflexão, não um diagnóstico. Os dias sem resposta ficam ausentes, nunca recebem nota zero.</p>
  303	      <section className={styles.historyChart} aria-label="Resumo automático do histórico"><span className={styles.eyebrow}>SEU PERCURSO</span><h3 style={{fontFamily:"Newsreader,serif",fontWeight:400,fontSize:"1.8rem",margin:".4rem 0"}}>Um olhar sobre seus últimos dias</h3><p>Uma visão dos registros disponíveis nos últimos 14 dias. A escala de 0 a 100 resume apenas as respostas ligadas a disposição, energia, perspectivas, enfrentamento e vínculos; não representa uma avaliação clínica. As outras respostas continuam disponíveis no histórico. Dias sem registro permanecem sem valor.</p>
  304	        {cycleEntries.length === 0 ? <><p>Seu percurso começa quando você guardar o primeiro registro. Não há pressa: os dias sem resposta ficam em branco.</p><Button variant="outline" onClick={() => setModal("history")}>Abrir histórico <ChevronRight size={16}/></Button></> : cycleEntries.some((e) => e.resultadoWho5?.versaoQuestionario === "v2" && e.resultadoWho5?.indiceGeral !== null && e.resultadoWho5?.indiceGeral !== undefined) ? <>
  305	          <div className={styles.chartScale}><span>100</span><span>50</span><span>0</span><small>Índice exploratório · cada coluna representa um dia</small></div><div className={styles.historyChartBars}>{Array.from({length:14},(_,i)=>{const d=new Date(today+"T12:00:00-03:00");d.setDate(d.getDate()-13+i);const key=new Intl.DateTimeFormat("en-CA",{timeZone:"America/Sao_Paulo"}).format(d);const entry=cycleEntries.find(e=>e.entryDate===key&&e.resultadoWho5?.versaoQuestionario==="v2"&&e.resultadoWho5?.indiceGeral!==null&&e.resultadoWho5?.indiceGeral!==undefined);const value=entry?.resultadoWho5?.indiceGeral;return <div className={styles.historyChartItem} key={key} title={dateLabel(key)+": "+(value==null?"sem registro":value+"/100")} aria-label={dateLabel(key)+": "+(value==null?"sem registro":value+" de 100")}><span>{value==null?"—":value}</span><div className={styles.historyChartTrack}><i style={{height:(value??0)+"%"}} /></div><small>{dateLabel(key)}</small></div>})}</div>
  306	          {(() => { const latest=[...cycleEntries].sort((a,b)=>b.entryDate.localeCompare(a.entryDate)).find(e=>e.resultadoWho5?.versaoQuestionario==="v2"&&e.resultadoWho5?.indiceGeral!==null&&e.resultadoWho5?.indiceGeral!==undefined); if(!latest) return null; const result=latest.resultadoWho5!; const axes=[["disposicao","Disposição","Perceba como você começou ou atravessou o dia.","Reserve um instante para notar o que trouxe alívio ou pesou."],["energia","Energia","Uma leitura subjetiva do ritmo que você sentiu.","Observe se precisa de descanso, água, alimentação ou uma pausa."],["sentido","Perspectivas","Como você percebe suas expectativas para os próximos dias.","Escolha um passo pequeno e possível para amanhã."],["resiliencia","Enfrentamento","Como você percebeu lidar com pensamentos e desafios.","Divida uma dificuldade em uma ação menor ou converse com alguém de confiança."],["vinculos","Vínculos","Como você sentiu sua conexão com outras pessoas.","Se fizer sentido, mande uma mensagem a alguém com quem se sinta à vontade."]] as const; return <><p className={styles.latestScore}><strong>Registro mais recente ({dateLabel(latest.entryDate)}): {result.indiceGeral}/100</strong><span>Resumo das respostas deste dia</span></p><div className={styles.axisFeedbackList}>{axes.map(([key,label,desc,tip])=>{const value=result.eixos[key];return <section key={key}><div className={styles.axisFeedbackHeading}><strong>{label}</strong><b>{value==null?"Sem dados":value+"/100"}</b></div><div className={styles.axisTrack} role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={value??0}><i style={{width:(value??0)+"%"}}/></div><p>{desc}</p><small>{value==null?"Ainda não há respostas suficientes para observar este aspecto.":tip}</small></section>})}</div><small>{result.aviso}</small></>})()}
  307	        </> : <p>Você já tem {cycleEntries.length} registro(s), mas ainda não há índice exploratório disponível para montar o gráfico. Continue registrando seus dias; lacunas não contam como zero.</p>}
  308	        {cycleEntries.length > 0 && <Button variant="outline" onClick={()=>setModal("history")}>Ver todos os registros <ChevronRight size={16}/></Button>}
  309	      </section>
  310	    </section>
  311	    <section className={styles.section}>
  312	      <div className={styles.sectionHeading}><div><span className={styles.eyebrow}>02 — REFLEXÃO GUIADA</span><h2>Reconhecer.<br/><em>Compreender. Agir.</em></h2></div><p>Uma exploração opcional em três passos. Você pode pular qualquer pergunta; não há resposta certa nem interpretação automática sobre você.</p></div>
  313	      <div className={styles.reflectionJourney}>
  314	        <article className={styles.reflectionStep}><span className={styles.reflectionNumber}>01</span><span className={styles.eyebrow}>RECONHECER</span><h3>O que está mais presente em você?</h3><p>Escolha o que chega mais perto. Sentir mais de uma coisa ou ainda não saber também é válido.</p><div className={styles.emotionChoices}>{Object.keys(actionIdeas).map((item) => <button type="button" key={item} className={emotion === item ? styles.emotionSelected : ""} aria-pressed={emotion === item} onClick={() => { setEmotion(item); setNextAction(""); }}>{item}</button>)}</div></article>
  315	        <article className={styles.reflectionStep}><span className={styles.reflectionNumber}>02</span><span className={styles.eyebrow}>COMPREENDER</span><h3>O que pode ter contribuído?</h3><p>Sem procurar culpados ou uma explicação perfeita, observe a situação, o pensamento e a necessidade por trás da experiência.</p><label htmlFor="reflection-situation">O que aconteceu ou ficou na sua cabeça?</label><textarea id="reflection-situation" value={reflectionSituation} onChange={(e) => setReflectionSituation(e.target.value)} rows={3} placeholder="Pode ser uma situação, uma preocupação ou algo que você ainda está tentando entender…"/><label htmlFor="reflection-thought">Do que você talvez esteja precisando agora?</label><textarea id="reflection-thought" value={reflectionThought} onChange={(e) => setReflectionThought(e.target.value)} rows={2} placeholder="Descanso, segurança, companhia, clareza, espaço… ou ainda não sei."/><Button onClick={() => void saveReflection("compreender")} disabled={savingReflection}>{savingReflection ? "Salvando…" : "Salvar compreensão"} <Bookmark size={16}/></Button></article>
  316	        <article className={styles.reflectionStep}><span className={styles.reflectionNumber}>03</span><span className={styles.eyebrow}>ESCOLHER UMA AÇÃO</span><h3>Qual pequeno passo faria sentido?</h3><p>Não precisa resolver tudo. Escolha algo possível para hoje — ou escreva outra ideia que combine melhor com você.</p>{emotion ? <div className={styles.emotionChoices}>{actionIdeas[emotion].map((item) => <button type="button" key={item} className={nextAction === item ? styles.emotionSelected : ""} aria-pressed={nextAction === item} onClick={() => setNextAction(item)}>{item}</button>)}</div> : <p className={styles.reflectionHint}>Escolha primeiro uma emoção no passo 1 para ver sugestões relacionadas.</p>}<label htmlFor="reflection-action">Meu próximo passo (opcional)</label><textarea id="reflection-action" value={nextAction} onChange={(e) => setNextAction(e.target.value)} rows={2} placeholder="Uma ação pequena e realista…"/><p className={styles.reflectionClosing}>{emotion ? `Hoje você identificou: ${emotion.toLocaleLowerCase("pt-BR")}.` : "Você pode começar apenas observando o que sente."} O objetivo é ampliar suas possibilidades, não avaliar se você está fazendo certo.</p><Button onClick={() => void saveReflection("agir")} disabled={savingReflection}>{savingReflection ? "Salvando…" : "Salvar meu próximo passo"} <Bookmark size={16}/></Button></article>
  317	      </div>
  318	      <p className={styles.privacyNote}>Esta reflexão é um recurso educativo de autoconhecimento, não terapia nem diagnóstico. Se o sofrimento estiver persistente ou intenso, conversar com um profissional de saúde mental pode ajudar.</p>
  319	      {savedReflections.length > 0 && <div className={styles.savedReflections}><span className={styles.eyebrow}>REFLEXÕES GUARDADAS NA SUA CONTA</span><p>Você pode voltar a estas palavras sempre que quiser.</p>{savedReflections.slice(0, 5).map((item) => <article key={item.entryDate}><strong>{dateLabel(item.entryDate)}{item.emotion ? ` · ${item.emotion}` : ""}</strong>{item.situation && <p><b>O que aconteceu:</b> {item.situation}</p>}{item.thought && <p><b>Do que eu precisava:</b> {item.thought}</p>}{item.nextAction && <p><b>Meu próximo passo:</b> {item.nextAction}</p>}<button type="button" onClick={() => { setEmotion(item.emotion); setReflectionSituation(item.situation); setReflectionThought(item.thought); setNextAction(item.nextAction); window.scrollTo({ top: document.querySelector(".reflectionJourney")?.getBoundingClientRect().top ? window.scrollY + (document.querySelector(".reflectionJourney")?.getBoundingClientRect().top ?? 0) - 100 : 0, behavior: "smooth" }); }}>Abrir para editar</button></article>)}</div>}
  320	    </section>
  321	    <section className={styles.section}>
  322	      <div className={styles.sectionHeading}><div><span className={styles.eyebrow}>03 — FERRAMENTAS DE CUIDADO</span><h2>Um apoio para <em>o agora.</em></h2></div><p>Recursos simples para consultar quando fizer sentido para você.</p></div>
  323	      <div className={styles.actionGrid}>
  324	        <article className={styles.actionCard}><div className={styles.actionIcon}><CalendarDays size={22}/></div><span className={styles.eyebrow}>14 DIAS DE JORNADA</span><h3>Seu histórico</h3><p>Acompanhe seus registros sem transformar os dias em uma cobrança.</p><div className={styles.cycleProgress}><i style={{ width: Math.min(100, cycleEntries.length / 14 * 100) + "%" }}/></div><div className={styles.cycleMeta}><strong>{cycleEntries.length} de 14 dias</strong><span>com registro</span></div><Button variant="outline" onClick={() => setModal("history")}>Ver respostas anteriores <ChevronRight size={16}/></Button></article>
  325	        <article className={styles.actionCard}><div className={styles.actionIcon}><Wind size={22}/></div><span className={styles.eyebrow}>UM INTERVALO</span><h3>Pausa de Descompressão</h3><p>Uma animação suave acompanha sua respiração. Você decide o ritmo e pode parar quando quiser.</p><div className={styles.breathPreview}><span/><span/><span/></div><Button onClick={() => { setBreathElapsed(0); setBreathRunning(false); setModal("breathing"); }}>Começar uma pausa <ChevronRight size={16}/></Button></article>
  326	        <article className={styles.actionCard + " " + styles.supportAction}><div className={styles.actionIcon}><Heart size={22}/></div><span className={styles.eyebrow}>VOCÊ NÃO PRECISA PASSAR POR ISSO SÓ</span><h3>Precisa de apoio?</h3><p>Se estiver difícil, uma pessoa preparada pode escutar. Em emergências, procure ajuda imediata.</p><div className={styles.emergencyButtons}><a href="tel:188"><strong>CVV · 188</strong><span>Escuta emocional gratuita</span></a><a href="tel:192"><strong>SAMU · 192</strong><span>Emergência de saúde</span></a></div><a className={styles.supportLink} href="https://cvv.org.br/" target="_blank" rel="noreferrer">Acessar o site do CVV ↗</a></article>
  327	      </div>
  328	      
  329	    </section>
  330	    <section className={styles.section + " " + styles.muralSection}>
... (output capped at 40000 chars — continue with read_file path: "pages/_index.tsx" offset: 331)