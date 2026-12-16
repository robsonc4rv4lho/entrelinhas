import React from "react";
import { useNavigate } from "react-router-dom";
import styles from "./WelcomePage.module.css";
import { staticAsset } from "../helpers/staticAssets";

export default function WelcomePage({ onContinueOffline }: { onContinueOffline: () => void }) {
  const navigate = useNavigate();
  return <main className={styles.shell}>
    <section className={styles.card} aria-labelledby="welcome-title">
      <img className={styles.logo} src={staticAsset("entrelinhas-icon.jpg")} alt="Símbolo do Entrelinhas" />
      <span className={styles.kicker}>UM LUGAR PARA SE ESCUTAR</span>
      <h1 id="welcome-title">Este espaço está disponível para você.</h1>
      <p className={styles.intro}>Você já possui cadastro?</p>
      <button className={styles.primary} onClick={() => navigate("/login")}>Sim, quero entrar na minha conta</button>
      <button className={styles.secondary} onClick={onContinueOffline}>Não, quero começar sem cadastro</button>
      <p className={styles.note}>Sem cadastro, rascunhos e registros ficam somente neste aparelho. Com conta, registros guardados são sincronizados com o Supabase quando há conexão. Registros do modo sem cadastro não são transferidos automaticamente para uma conta.</p>
      <details className={styles.privacyDetails}>
        <summary>Privacidade e armazenamento</summary>
        <p>Rascunhos ficam no aparelho. No modo sem cadastro, os registros também ficam apenas nele; com conta, registros guardados sincronizam quando há conexão. Apagar os dados do navegador ou desinstalar o app pode causar perda dos dados locais. Suas anotações não são enviadas para interpretação por inteligência artificial.</p>
      </details>
    </section>
    <footer>ENTRELINHAS · AUTOCONHECIMENTO SEM RÓTULOS</footer>
  </main>;
}
