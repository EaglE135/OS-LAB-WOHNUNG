import { useState } from "react";

export function LoginScreen({ onSignIn }) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState("idle"); // idle | sending | sent | error
  const [errMsg, setErrMsg] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    if (!email || !email.includes("@")) {
      setStatus("error");
      setErrMsg("Introduce un email válido.");
      return;
    }
    setStatus("sending");
    setErrMsg("");
    try {
      await onSignIn(email.trim().toLowerCase());
      setStatus("sent");
    } catch (err) {
      setStatus("error");
      setErrMsg(err.message || "Error enviando el enlace.");
    }
  }

  return (
    <div className="auth-screen">
      <div className="auth-card">
        <div className="brand-mark">W</div>
        <h1>Wohnung Admin OS</h1>
        <p>
          Te enviamos un enlace mágico a tu email. Al hacer click entras —
          sin contraseñas, sin instalar nada.
        </p>

        <form className="auth-form" onSubmit={handleSubmit}>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="tu@email.com"
            autoComplete="email"
            inputMode="email"
            required
            disabled={status === "sending" || status === "sent"}
          />

          <button
            type="submit"
            className="primary-button"
            disabled={status === "sending" || status === "sent"}
          >
            {status === "sending" && <span className="spinner" />}
            {status === "sending" ? "Enviando…" : status === "sent" ? "Enlace enviado" : "Recibir enlace"}
          </button>
        </form>

        {status === "sent" && (
          <div className="auth-feedback">
            Revisa tu bandeja de entrada (y la carpeta de spam). El enlace caduca en 1 hora.
          </div>
        )}

        {status === "error" && (
          <div className="auth-feedback error">{errMsg}</div>
        )}

        <div className="auth-mode-toggle">
          Sincronización en la nube · multi-dispositivo
        </div>
      </div>
    </div>
  );
}
