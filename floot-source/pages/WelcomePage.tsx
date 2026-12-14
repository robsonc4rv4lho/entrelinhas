import React from "react";
import { useNavigate } from "react-router-dom";
import styles from "./WelcomePage.module.css";
import { staticAsset } from "../helpers/staticAssets";

export default function WelcomePage({ onContinueOffline }: { onContinueOffline: () => void }) {
  const navigate = useNavigate();
  return <main className={styles.shell}>
    <section className={styles.card} aria-labelledby="welcome-title">
      <img className={styles.logo} src={staticAsset("entrelinhas-icon.svg")} alt="Símbolo do Entrelinhas" />
      <span className={styles.kicker}>UM LUGAR PARA SE ESCUTAR</span>
      <h1 id="welcome-title">Este espaço está disponível para você.</h1>
      <p className={styles.intro}>Você já possui cadastro?</p>
      <button className={styles.primary} onClick={() => navigate("/login")}>Sim, quero entrar na minha conta</button>
      <button className={styles.secondary} onClick={onContinueOffline}>Não, quero começar sem cadastro</button>
      <p className={styles.note}>Sem cadastro, rascunhos e registros ficam somente neste aparelho e não são enviados à nuvem. Se os dados do navegador forem apagados ou o aplicativo for desinstalado, eles podem ser perdidos. Com conta, os registros guardados são sincronizados com o Supabase quando há conexão.</p>
    </section>
    <footer>ENTRELINHAS · AUTOCONHECIMENTO SEM RÓTULOS</footer>
  </main>;
}
