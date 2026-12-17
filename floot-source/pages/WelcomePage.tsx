import React from "react";
import { useNavigate } from "react-router-dom";
import styles from "./WelcomePage.module.css";
import { staticAsset } from "../helpers/staticAssets";

export default function WelcomePage({ onContinueOffline }: { onContinueOffline: () => void }) {
  const navigate = useNavigate();
  return <main className={styles.shell}>
    <section className={styles.card} aria-labelledby="welcome-title">
      <img className={styles.logo} src={staticAsset("entrelinhas-neon-emblem.webp")} alt="Símbolo do Entrelinhas" />
      <span className={styles.kicker}>UM LUGAR PARA SE ESCUTAR</span>
      <h1 id="welcome-title">Que bom ter você aqui.</h1>
      <p className={styles.intro}>Você já possui cadastro?</p>
      <button className={styles.primary} onClick={() => navigate("/login")}>Sim, quero entrar na minha conta</button>
      <button className={styles.secondary} onClick={onContinueOffline}>Não, quero começar sem cadastro</button>
      <p className={styles.note}>Sem cadastro, seus registros ficam somente neste aparelho. Para sincronizar entre dispositivos, entre ou crie uma conta. Registros locais não são transferidos automaticamente para uma conta.</p>
    </section>
    <footer>ENTRELINHAS · AUTOCONHECIMENTO SEM RÓTULOS</footer>
  </main>;
}
