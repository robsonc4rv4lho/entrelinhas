import "./apiBridge";
import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import "../floot-source/base.css";
import LoginPage from "../floot-source/pages/login";
import HomePage from "../floot-source/pages/_index";
import AdminPage from "../floot-source/pages/admin";
import { IndependentProviders } from "./IndependentProviders";
import { useAuth } from "../floot-source/helpers/useAuth";
import WelcomePage from "../floot-source/pages/WelcomePage";

function EntryGate() {
  const { authState } = useAuth();
  const [guestMode, setGuestMode] = React.useState(() => localStorage.getItem("entrelinhas.access-choice") === "guest");
  const hasAccount = authState.type === "authenticated" && !authState.user.isAnonymous;
  if (hasAccount || guestMode) return <HomePage />;
  return <WelcomePage onContinueOffline={() => {
    localStorage.setItem("entrelinhas.access-choice", "guest");
    setGuestMode(true);
  }} />;
}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <IndependentProviders>
        <Routes>
          <Route path="/" element={<EntryGate />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </IndependentProviders>
    </BrowserRouter>
  </React.StrictMode>,
);
