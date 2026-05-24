import { useEffect, useState } from "react";
import { PORTALS } from "../../portals/index.js";
import {
  saveEmailAccount,
  fetchEmailAccount,
  fetchPortalConfigurations,
  markPortalConfigured,
  saveTelegramSettings,
  fetchTelegramSettings,
} from "../../api/setupApi.js";

const STEPS = [
  { id: "intro",    title: "Bienvenida" },
  { id: "gmail",    title: "Crear Gmail dedicado" },
  { id: "app-pw",   title: "App password" },
  { id: "connect",  title: "Conectar email" },
  { id: "portals",  title: "Configurar portales" },
  { id: "telegram", title: "Telegram (opcional)" },
  { id: "done",     title: "Listo" },
];

export function SetupWizard({ user, preferences, onClose, onConfigured }) {
  const [stepIndex, setStepIndex] = useState(0);
  const [emailAccount, setEmailAccount] = useState(null);
  const [portals, setPortals] = useState([]);
  const [telegram, setTelegram] = useState(null);

  useEffect(() => {
    if (!user) return;
    Promise.all([
      fetchEmailAccount(user.id),
      fetchPortalConfigurations(user.id),
      fetchTelegramSettings(user.id),
    ]).then(([e, p, t]) => {
      setEmailAccount(e);
      setPortals(p || []);
      setTelegram(t);
    });
  }, [user]);

  const step = STEPS[stepIndex];
  const next = () => setStepIndex((i) => Math.min(STEPS.length - 1, i + 1));
  const back = () => setStepIndex((i) => Math.max(0, i - 1));
  const goto = (id) => setStepIndex(STEPS.findIndex((s) => s.id === id));

  return (
    <div className="wizard-overlay">
      <div className="wizard-card">
        <header className="wizard-header">
          <div>
            <span className="eyebrow">Configuración inicial</span>
            <h2>{step.title}</h2>
          </div>
          <button className="ghost-button" onClick={onClose} aria-label="Cerrar">✕</button>
        </header>

        <div className="wizard-progress">
          {STEPS.map((s, i) => (
            <span
              key={s.id}
              className={`wizard-pip ${i === stepIndex ? "active" : ""} ${i < stepIndex ? "done" : ""}`}
              title={s.title}
            />
          ))}
        </div>

        <div className="wizard-body">
          {step.id === "intro" && <StepIntro onNext={next} />}
          {step.id === "gmail" && <StepGmail onNext={next} onBack={back} />}
          {step.id === "app-pw" && <StepAppPassword onNext={next} onBack={back} />}
          {step.id === "connect" && (
            <StepConnect
              userId={user.id}
              existing={emailAccount}
              onSaved={(e) => { setEmailAccount(e); next(); }}
              onBack={back}
            />
          )}
          {step.id === "portals" && (
            <StepPortals
              userId={user.id}
              preferences={preferences}
              portals={portals}
              onUpdate={setPortals}
              onNext={next}
              onBack={back}
            />
          )}
          {step.id === "telegram" && (
            <StepTelegram
              userId={user.id}
              existing={telegram}
              onSaved={(t) => { setTelegram(t); next(); }}
              onSkip={next}
              onBack={back}
            />
          )}
          {step.id === "done" && (
            <StepDone
              emailAccount={emailAccount}
              portals={portals}
              telegram={telegram}
              onClose={() => { onConfigured?.(); onClose(); }}
              onEditEmail={() => goto("connect")}
              onEditPortals={() => goto("portals")}
            />
          )}
        </div>
      </div>
    </div>
  );
}

// ============= STEP COMPONENTS =============

function StepIntro({ onNext }) {
  return (
    <>
      <p className="wizard-text">
        Vamos a configurar el sistema en ~10 minutos. Necesitas:
      </p>
      <ul className="wizard-list">
        <li>Crear un Gmail nuevo y dedicado (no uses tu correo personal).</li>
        <li>Generar una "app password" en Google (no es tu contraseña normal).</li>
        <li>Conectarla aquí — el app verifica que funciona.</li>
        <li>Configurar las alertas en los 5 portales (un click por portal).</li>
        <li>(Opcional) Conectar un bot de Telegram para avisos al móvil.</li>
      </ul>
      <p className="wizard-text" style={{ color: "var(--muted)", fontSize: 13 }}>
        Todo es gratis. Lo configuras una vez y se olvida.
      </p>
      <div className="wizard-actions">
        <button className="primary-button" onClick={onNext}>Empezar</button>
      </div>
    </>
  );
}

function StepGmail({ onNext, onBack }) {
  return (
    <>
      <p className="wizard-text">
        Crea un Gmail nuevo dedicado. No reutilices tu cuenta personal — los emails de los portales
        son frecuentes y queremos mantenerlos aislados.
      </p>
      <ol className="wizard-list ordered">
        <li>
          Abre{" "}
          <a href="https://accounts.google.com/signup" target="_blank" rel="noreferrer">
            accounts.google.com/signup
          </a>{" "}en una pestaña nueva.
        </li>
        <li>Crea la cuenta con un nombre tipo <code>miwohnung.alzenau@gmail.com</code> o similar.</li>
        <li>Verifica con un número de móvil (Google lo pide; puedes usar el tuyo).</li>
        <li>Anota la dirección — la pondrás en el siguiente paso.</li>
      </ol>
      <div className="wizard-actions">
        <button className="secondary-button" onClick={onBack}>← Atrás</button>
        <button className="primary-button" onClick={onNext}>Gmail creado, siguiente →</button>
      </div>
    </>
  );
}

function StepAppPassword({ onNext, onBack }) {
  return (
    <>
      <p className="wizard-text">
        Google no permite contraseñas normales para apps externas desde 2022.
        Necesitas una <strong>app password</strong> de 16 caracteres específica para esto.
      </p>
      <ol className="wizard-list ordered">
        <li>
          Inicia sesión con el Gmail nuevo en{" "}
          <a href="https://myaccount.google.com/security" target="_blank" rel="noreferrer">
            myaccount.google.com/security
          </a>.
        </li>
        <li>
          Activa <strong>2-Step Verification</strong> (Verificación en dos pasos).
          Es obligatorio para poder generar app passwords.
        </li>
        <li>
          Una vez activada, ve a{" "}
          <a href="https://myaccount.google.com/apppasswords" target="_blank" rel="noreferrer">
            myaccount.google.com/apppasswords
          </a>.
        </li>
        <li>
          Crea una nueva app password con el nombre <code>Wohnung OS</code>.
        </li>
        <li>
          Copia los 16 caracteres que te da (sin los espacios). Los pegas en el siguiente paso.
        </li>
      </ol>
      <p className="wizard-text" style={{ color: "var(--muted)", fontSize: 12 }}>
        Esta contraseña la puedes revocar en cualquier momento desde la misma página.
      </p>
      <div className="wizard-actions">
        <button className="secondary-button" onClick={onBack}>← Atrás</button>
        <button className="primary-button" onClick={onNext}>Listo, siguiente →</button>
      </div>
    </>
  );
}

function StepConnect({ userId, existing, onSaved, onBack }) {
  const [email, setEmail] = useState(existing?.email || "");
  const [pw, setPw] = useState("");
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");

  async function submit(e) {
    e.preventDefault();
    setErr("");
    if (!email.includes("@")) { setErr("Email no válido"); return; }
    if (pw.replace(/\s/g, "").length < 8) { setErr("La app password tiene 16 caracteres"); return; }
    setSaving(true);
    try {
      const saved = await saveEmailAccount(userId, {
        email, appPassword: pw.replace(/\s/g, ""),
      });
      onSaved(saved);
    } catch (e2) {
      setErr(e2.message || "Error guardando");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <p className="wizard-text">
        Pega aquí el email dedicado y la app password de 16 caracteres.
      </p>
      <form className="auth-form" onSubmit={submit}>
        <label className="field-label">Email dedicado</label>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="miwohnung.alzenau@gmail.com"
          autoComplete="off"
          required
        />
        <label className="field-label">App password (16 caracteres)</label>
        <input
          type="password"
          value={pw}
          onChange={(e) => setPw(e.target.value)}
          placeholder="abcd efgh ijkl mnop"
          autoComplete="off"
          required
        />
        {err && <div className="auth-feedback error">{err}</div>}
        {existing && (
          <div className="auth-feedback">
            Ya tienes <strong>{existing.email}</strong> guardado. Si lo cambias se reemplazará.
          </div>
        )}
        <div className="wizard-actions">
          <button type="button" className="secondary-button" onClick={onBack}>← Atrás</button>
          <button type="submit" className="primary-button" disabled={saving}>
            {saving && <span className="spinner" />}
            {saving ? "Guardando…" : "Guardar y continuar →"}
          </button>
        </div>
      </form>
      <p className="wizard-text" style={{ color: "var(--muted)", fontSize: 12, marginTop: 14 }}>
        La contraseña se guarda encriptada. La verificación IMAP la hace el worker
        en GitHub Actions, no el navegador.
      </p>
    </>
  );
}

function StepPortals({ userId, preferences, portals, onUpdate, onNext, onBack }) {
  const configured = new Set(portals.filter((p) => p.is_configured).map((p) => p.portal_id));

  async function toggle(portalId, value) {
    await markPortalConfigured(userId, portalId, value);
    const fresh = await fetchPortalConfigurations(userId);
    onUpdate(fresh);
  }

  return (
    <>
      <p className="wizard-text">
        Para cada portal: pulsa "Abrir y configurar", se abre la página con tus parámetros
        ya rellenos. Logueate con el Gmail dedicado, guarda la búsqueda y activa alertas
        por email. Vuelve aquí y marca como hecho.
      </p>
      <div className="portal-list">
        {PORTALS.map((portal) => {
          const url = portal.buildSavedSearchUrl(preferences);
          const isDone = configured.has(portal.id);
          return (
            <div key={portal.id} className={`portal-row ${isDone ? "done" : ""}`}>
              <div className="portal-row-left">
                <div className="portal-dot" style={{ background: portal.color }} />
                <div>
                  <strong>{portal.name}</strong>
                  <p>{portal.setupHelp}</p>
                </div>
              </div>
              <div className="portal-row-actions">
                <a href={url} target="_blank" rel="noreferrer" className="secondary-button">
                  Abrir ↗
                </a>
                <button
                  className={isDone ? "primary-button" : "ghost-button"}
                  onClick={() => toggle(portal.id, !isDone)}
                  title="Marcar como configurado"
                >
                  {isDone ? "✓ Configurado" : "Marcar hecho"}
                </button>
              </div>
            </div>
          );
        })}
      </div>
      <div className="wizard-actions">
        <button className="secondary-button" onClick={onBack}>← Atrás</button>
        <button className="primary-button" onClick={onNext}>Continuar →</button>
      </div>
    </>
  );
}

function StepTelegram({ userId, existing, onSaved, onSkip, onBack }) {
  const [botToken, setBotToken] = useState("");
  const [chatId, setChatId] = useState(existing?.chat_id || "");
  const [minScore, setMinScore] = useState(existing?.min_score ?? 80);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");

  async function submit(e) {
    e.preventDefault();
    setErr("");
    if (!botToken && !existing) { setErr("Falta el token del bot"); return; }
    if (!chatId) { setErr("Falta el chat ID"); return; }
    setSaving(true);
    try {
      const saved = await saveTelegramSettings(userId, {
        botToken: botToken || undefined,
        chatId, minScore: Number(minScore), enabled: true,
      });
      onSaved(saved);
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <p className="wizard-text">
        Opcional. Recibe notificación push en el móvil cuando aparezca una oferta con score
        alto. Para crear el bot:
      </p>
      <ol className="wizard-list ordered">
        <li>Abre Telegram y busca <strong>@BotFather</strong>.</li>
        <li>Envía <code>/newbot</code>. Sigue las instrucciones — nómbralo como quieras.</li>
        <li>BotFather te da un <strong>token</strong> tipo <code>123456:ABC-DEF...</code>. Cópialo.</li>
        <li>Busca tu propio bot por su username, envíale "Hola" para iniciarlo.</li>
        <li>
          Abre{" "}
          <a href="https://api.telegram.org/bot[TOKEN]/getUpdates" target="_blank" rel="noreferrer">
            api.telegram.org/bot[TOKEN]/getUpdates
          </a>{" "}
          reemplazando [TOKEN] por tu token. Verás un JSON con <code>"chat":{"{"}"id":...{"}"}</code>.
          Ese número es tu chat ID.
        </li>
      </ol>
      <form className="auth-form" onSubmit={submit}>
        <label className="field-label">Bot token {existing && "(dejar vacío para conservar el actual)"}</label>
        <input
          type="text"
          value={botToken}
          onChange={(e) => setBotToken(e.target.value)}
          placeholder="123456:ABC-DEF1234..."
          autoComplete="off"
        />
        <label className="field-label">Tu chat ID</label>
        <input
          type="text"
          value={chatId}
          onChange={(e) => setChatId(e.target.value)}
          placeholder="123456789"
          autoComplete="off"
          required
        />
        <label className="field-label">Notificar si score ≥</label>
        <input
          type="number"
          value={minScore}
          onChange={(e) => setMinScore(e.target.value)}
          min={0} max={100}
        />
        {err && <div className="auth-feedback error">{err}</div>}
        <div className="wizard-actions">
          <button type="button" className="secondary-button" onClick={onBack}>← Atrás</button>
          <button type="button" className="ghost-button" onClick={onSkip}>Saltar</button>
          <button type="submit" className="primary-button" disabled={saving}>
            {saving && <span className="spinner" />}
            {saving ? "Guardando…" : "Guardar y continuar →"}
          </button>
        </div>
      </form>
    </>
  );
}

function StepDone({ emailAccount, portals, telegram, onClose, onEditEmail, onEditPortals }) {
  const configuredCount = portals.filter((p) => p.is_configured).length;

  return (
    <>
      <p className="wizard-text">
        ✅ Setup completo. A partir de ahora, cuando los portales manden alertas por email
        a <strong>{emailAccount?.email || "(pendiente)"}</strong>, el worker de GitHub
        Actions las leerá cada 15 min y meterá las ofertas en tu app.
      </p>

      <div className="summary-card">
        <div className="summary-row">
          <span>Email conectado</span>
          <span>{emailAccount?.email ? "✓ " + emailAccount.email : "—"}</span>
          <button className="ghost-button" onClick={onEditEmail}>editar</button>
        </div>
        <div className="summary-row">
          <span>Portales configurados</span>
          <span>{configuredCount} / {PORTALS.length}</span>
          <button className="ghost-button" onClick={onEditPortals}>editar</button>
        </div>
        <div className="summary-row">
          <span>Telegram</span>
          <span>{telegram?.enabled ? "✓ activo" : "no configurado"}</span>
        </div>
      </div>

      <p className="wizard-text" style={{ color: "var(--muted)", fontSize: 13 }}>
        Próximos pasos importantes (los harás <strong>una sola vez</strong>):
        forkear el repo, configurar los GitHub Secrets, activar GitHub Actions.
        Las instrucciones están en <code>SETUP_PASO_A_PASO.md</code>.
      </p>

      <div className="wizard-actions">
        <button className="primary-button" onClick={onClose}>Cerrar wizard</button>
      </div>
    </>
  );
}
