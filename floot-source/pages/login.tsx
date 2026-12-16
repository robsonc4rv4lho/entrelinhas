import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Pause, Play } from "lucide-react";
import { PasswordLoginForm } from "../components/PasswordLoginForm";
import { PasswordRegisterForm } from "../components/PasswordRegisterForm";
import styles from "./login.module.css";
import { staticAsset } from "../helpers/staticAssets";

export default function LoginPage() {
  const [register, setRegister] = useState(false);
   10	  const [slideIndex, setSlideIndex] = useState(0);
   11	  const [slidesPaused, setSlidesPaused] = useState(() => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
   12	  const slides = [
   13	    { src: staticAsset("3bf93828-9311-4ded-ad0a-74db5788c1ca.png"), alt: "Gato siamês de olhos azuis em quarto aconchegante, luz de abajur e janela ao entardecer", note: "um espaço para observar o próprio dia" },
   14	    { src: staticAsset("56237e32-e51c-4afd-9748-38767dfcaa0f.png"), alt: "Redemoinhos emocionais que se suavizam no horizonte", note: "palavras no seu próprio tempo" },
   15	    { src: staticAsset("0d400282-c9fb-44c8-9b88-e4f52541fd56.png"), alt: "Um caminho sereno em direção à luz do amanhecer", note: "uma pausa, se fizer sentido" },
   16	    { src: staticAsset("9d18e9f3-63f1-4275-9377-789ed9dc6a0b.png"), alt: "Luar refletido em um lago silencioso", note: "o que você quiser guardar" },
   17	    { src: staticAsset("4d68e345-82fa-493d-949d-32e718ae1ee0.png"), alt: "Uma figura sob o céu violeta, com luzes acolhedoras ao longe", note: "sem respostas obrigatórias" },
   18	    { src: staticAsset("aa9accde-5c2e-44ae-b645-9ce05ebb0d52.png"), alt: "Flores delicadas iluminadas pelo sol que atravessa a janela", note: "um lugar para se escutar" },
   19	    { src: staticAsset("7ecca402-b678-4d2c-95b1-a7e5f6ac2d13.png"), alt: "Uma pessoa respira com calma diante de montanhas e nuvens suaves", note: "seu ritmo, suas escolhas" },
   20	    { src: staticAsset("0614f64e-61b1-4e00-93a6-5146298d938a.png"), alt: "Um caderno aberto e uma caneta junto à janela no entardecer", note: "escreva apenas se quiser" },
   21	    { src: staticAsset("0fee7b0a-50fe-4849-8156-a6aa586d117b.png"), alt: "Chuva delicada na janela e luz morna em um quarto tranquilo", note: "um registro sem julgamentos" },
   22	    { src: staticAsset("61a0859f-3a94-4200-a240-808b0f1228ad.png"), alt: "Um caminho entre colinas conduzindo à luz suave do amanhecer", note: "um espaço aberto à reflexão" },
   23	  ];
   24	  useEffect(() => {
   25	    if (slidesPaused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
   26	    const timer = window.setInterval(() => setSlideIndex((current) => (current + 1) % slides.length), 5500);
   27	    return () => window.clearInterval(timer);
   28	  }, [slides.length, slidesPaused]);
   29	  const activeSlide = slides[slideIndex];
   30	  return <main className={styles.shell}>
   31	    <Link to="/" className={styles.brand}><img className={styles.brandMark} src={staticAsset("entrelinhas-icon.jpg")} alt="" /><span>ENTRELINHAS<small>UM LUGAR PARA SE ESCUTAR</small></span></Link>
   32	    <div className={styles.layout}>
   33	      <section className={styles.story} aria-label="Bem-vindo ao Entrelinhas">
   34	        <div className={styles.storyCopy}><span className={styles.storyKicker}><i /> UM MOMENTO PARA VOCÊ</span><h1><span>Nem todo sentimento precisa de uma resposta.</span><em>Às vezes, só de espaço.</em></h1><p>Um lugar para fazer uma pausa, perceber como você está e registrar o que as palavras ainda estão tentando explicar.</p></div>
   35	        <div className={styles.artFrame} role="region" aria-label="Carrossel de ilustrações do Entrelinhas"><img key={activeSlide.src} className={styles.artImage} src={activeSlide.src} alt={activeSlide.alt} /><span className={styles.artGlow} /><span className={styles.floatNote} key={activeSlide.note}>{activeSlide.note}</span><button type="button" className={styles.slideToggle} onClick={() => setSlidesPaused((paused) => !paused)} aria-pressed={slidesPaused} aria-label={slidesPaused ? "Retomar troca automática das ilustrações" : "Pausar troca automática das ilustrações"}>{slidesPaused ? <><Play size={14}/> Retomar</> : <><Pause size={14}/> Pausar</>}</button><div className={styles.slideDots} role="group" aria-label="Escolher ilustração">{slides.map((slide, index) => <button key={slide.src} type="button" className={index === slideIndex ? styles.slideDotActive : styles.slideDot} aria-label={`Mostrar ilustração ${index + 1} de ${slides.length}`} aria-pressed={index === slideIndex} onClick={() => setSlideIndex(index)} />)}</div></div>
   36	        <div className={styles.welcomeCards} aria-label="Como o Entrelinhas acolhe você"><article className={styles.welcomeCard}><span className={styles.welcomeIcon}>♡</span><div><h2>Do seu jeito</h2><p>“Não sei dizer” também é uma resposta válida.</p></div></article><article className={styles.welcomeCard}><span className={styles.welcomeIcon}>☾</span><div><h2>No seu próprio ritmo</h2><p>Uma pergunta de cada vez, com calma.</p></div></article><article className={styles.welcomeCard}><span className={styles.welcomeIcon}>✧</span><div><h2>Escuta e reflexão</h2><p>Observe seus sentimentos com curiosidade.</p></div></article></div>
   37	      </section>
   38	      <section className={styles.card} aria-label={register ? "Criar conta" : "Entrar na conta"}><div className={styles.eyebrow}>{register ? "COMECE COM CALMA" : "SEU ESPAÇO CONTINUA AQUI"}</div><h2>{register ? "Crie sua conta" : "Este espaço está disponível para você."}</h2><p className={styles.cardIntro}>{register ? "Crie seu espaço pessoal para acompanhar seus registros." : "Entre para continuar seu diário e acessar seus registros sincronizados."}</p><div className={styles.tabs} role="tablist" aria-label="Acesso"><button type="button" role="tab" aria-selected={!register} className={!register ? styles.active : ""} onClick={() => setRegister(false)}>Entrar</button><button type="button" role="tab" aria-selected={register} className={register ? styles.active : ""} onClick={() => setRegister(true)}>Criar conta</button></div>{register ? <PasswordRegisterForm /> : <PasswordLoginForm />}<p className={styles.adminAccess}><Link to="/admin">Acessar painel administrativo</Link></p><p className={styles.privacy}>Suas respostas e anotações ficam vinculadas à sua conta e sincronizam quando há internet. Registros feitos sem cadastro permanecem separados neste aparelho e não são transferidos automaticamente. O app não faz diagnósticos nem substitui acompanhamento profissional.</p></section>
   39	    </div>
   40	    <footer>ENTRELINHAS · AUTOCONHECIMENTO SEM RÓTULOS<span className={styles.credit}>Idealizado por Robson Carvalho</span><span className={styles.credit}>Precisa de apoio? <a href="tel:188">CVV 188</a> · Emergência de saúde: <a href="tel:192">SAMU 192</a></span></footer>
   41	  </main>;
   42	}