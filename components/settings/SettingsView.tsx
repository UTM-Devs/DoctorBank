"use client";

import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { signOut, useSession } from "next-auth/react";
import { useTheme } from "next-themes";
import { AnimatePresence, motion, type Variants } from "framer-motion";
import TopNav from "@/components/TopNav";
import SmoothScroll from "@/components/SmoothScroll";

type Account = {
  name: string | null;
  email: string;
  image: string | null;
  memberSince: string;
  chatsStarted: number;
  savedChats: number;
};

type ModelInfo = {
  id: string;
  name: string;
  model: string;
  family: "Gemini" | "Gemma";
  badge: string;
  description: string;
  available: boolean;
  provider: "ai-studio" | "vertex";
};

type ProviderInfo = {
  configured: boolean;
  mode: "ai-studio" | "vertex";
  liveApiSupported: boolean;
};

const MODEL_KEY = "doctorbankai.model";

const container: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08, delayChildren: 0.04 } },
};
const rise: Variants = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] } },
};

const card = "m3-card p-6 sm:p-8 shadow-lg shadow-black/5";
const primaryBtn =
  "touch-target inline-flex items-center justify-center rounded-full gemini-gradient-bg px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition-opacity hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50";
const ghostBtn =
  "touch-target inline-flex items-center justify-center rounded-full border border-outline bg-surface-high px-6 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-surface-variant";

const fmtDate = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) : null;

function SectionTitle({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header className="mb-5">
      <h2 className="text-xl font-extrabold tracking-tight text-foreground sm:text-2xl">{title}</h2>
      {children && <p className="mt-1 text-sm leading-6 text-brand-muted">{children}</p>}
    </header>
  );
}

function Avatar({ image, name, size }: { image: string | null; name: string | null; size: number }) {
  const initial = name?.charAt(0).toUpperCase() || "U";
  return image ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={image}
      alt=""
      width={size}
      height={size}
      referrerPolicy="no-referrer"
      className="rounded-full object-cover border border-outline"
      style={{ width: size, height: size }}
    />
  ) : (
    <span
      aria-hidden
      className="flex items-center justify-center rounded-full gemini-gradient-bg font-bold text-white"
      style={{ width: size, height: size, fontSize: size / 2.4 }}
    >
      {initial}
    </span>
  );
}

export default function SettingsView() {
  const { data: session, status } = useSession();
  const [account, setAccount] = useState<Account | null>(null);
  const [loadError, setLoadError] = useState("");

  const [models, setModels] = useState<ModelInfo[]>([]);
  const [provider, setProvider] = useState<ProviderInfo | null>(null);
  const [liveVoiceModel, setLiveVoiceModel] = useState("");
  const [modelsLoaded, setModelsLoaded] = useState(false);
  const [model, setModel] = useState<string>("");
  const [modelMsg, setModelMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const [deleteOpen, setDeleteOpen] = useState(false);

  useEffect(() => {
    if (status !== "authenticated") return;
    let cancelled = false;
    Promise.all([
      fetch("/api/settings/account", { cache: "no-store" }),
      fetch("/api/settings/model", { cache: "no-store" }),
    ])
      .then(async ([a, m]) => {
        if (!a.ok) throw new Error();
        const acc = (await a.json()) as Account;
        const mJson = m.ok ? await m.json() : {};
        const list = (mJson.models as ModelInfo[]) ?? [];
        const usable = list.filter((x) => x.available);
        let saved: string | null = null;
        try {
          saved = localStorage.getItem(MODEL_KEY);
        } catch {
          /* ignore */
        }
        const selected = usable.find((x) => x.id === saved)?.id ?? usable[0]?.id ?? "";
        if (cancelled) return;
        setAccount(acc);
        setModels(list);
        setProvider(mJson.provider ?? null);
        setLiveVoiceModel(mJson.liveVoiceModel ?? "");
        setModel(selected);
        setModelsLoaded(true);
        setLoadError("");
      })
      .catch(() => {
        if (!cancelled) setLoadError("We couldn't load your settings. Refresh the page to try again.");
      });
    return () => {
      cancelled = true;
    };
  }, [status]);

  const chooseModel = (id: string) => {
    const info = models.find((m) => m.id === id);
    if (!info || !info.available || id === model) return;
    setModel(id);
    try {
      localStorage.setItem(MODEL_KEY, id);
      setModelMsg({ ok: true, text: `Saved. ${info.name} will power your next studio messages.` });
    } catch {
      setModelMsg({ ok: false, text: "Browser storage is blocked; selection will reset after refresh." });
    }
  };

  const shownName = account?.name ?? session?.user?.name ?? null;
  const shownEmail = account?.email ?? session?.user?.email ?? "";
  const shownImage = account?.image ?? session?.user?.image ?? null;

  return (
    <div className="flex min-h-dvh flex-col items-center px-3 pb-16 pt-24 sm:px-6 md:px-8 md:pt-28 bg-surface">
      <SmoothScroll />
      <TopNav view="dashboard" />

      <div className="w-full max-w-[1100px]">
        <motion.div variants={container} initial="hidden" animate="show" className="mb-8">
          <motion.h1 variants={rise} className="text-4xl font-extrabold tracking-tight text-foreground sm:text-5xl">
            Settings
          </motion.h1>
          <motion.p variants={rise} className="mt-2 max-w-2xl text-base text-brand-muted sm:text-lg">
            Configure your Google Gemini / Gemma model preference, adaptive Material 3 theme, and Google account security.
          </motion.p>
        </motion.div>

        {loadError && (
          <p role="alert" className="mb-6 rounded-2xl border border-red-400/50 bg-red-500/10 p-4 text-sm text-red-500">
            {loadError}
          </p>
        )}

        <motion.div variants={container} initial="hidden" animate="show" className="grid items-start gap-6 lg:grid-cols-[1fr_320px]">
          <motion.aside variants={rise} aria-label="Signed in account" className="order-first lg:sticky lg:top-24 lg:order-last">
            <div className={card}>
              <p className="text-xs font-mono font-bold uppercase tracking-wider text-brand-muted">Signed in as</p>
              <div className="mt-4 flex items-center gap-4">
                <Avatar image={shownImage} name={shownName} size={56} />
                <div className="min-w-0">
                  <p className="truncate font-bold text-foreground">{shownName || "Doctor Bank AI user"}</p>
                  <span className="mt-1 inline-block rounded-full bg-brand-primary/15 px-2.5 py-0.5 text-xs font-bold text-brand-primary">
                    Gemini AI Studio
                  </span>
                </div>
              </div>

              <div className="mt-5 rounded-2xl bg-surface-high border border-outline p-4">
                <p className="text-xs font-semibold text-brand-muted">Google account</p>
                <p className="mt-1 break-all text-sm font-bold text-foreground">
                  {shownEmail || "…"}
                </p>
              </div>

              {account && (
                <dl className="mt-5 space-y-2 text-sm">
                  <div className="flex justify-between gap-4">
                    <dt className="text-brand-muted">Member since</dt>
                    <dd className="font-semibold text-foreground">{fmtDate(account.memberSince)}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-brand-muted">Saved sessions</dt>
                    <dd className="font-semibold text-foreground">{account.savedChats}</dd>
                  </div>
                </dl>
              )}

              <button type="button" onClick={() => signOut({ callbackUrl: "/" })} className={`${ghostBtn} mt-6 w-full`}>
                Sign out
              </button>
            </div>
          </motion.aside>

          <div className="min-w-0 space-y-6">
            {/* Gemini & Gemma Model Selection */}
            <motion.section variants={rise} id="ai-model" className={card} aria-labelledby="model-h">
              <div id="model-h">
                <SectionTitle title="Google Gemini &amp; Gemma Models">
                  Choose which model powers Doctor Bank AI&apos;s ADK multi-agent studio.
                </SectionTitle>
              </div>

              {provider && (
                <div className="mb-4 flex flex-wrap gap-2">
                  <span className="rounded-full bg-surface-high border border-outline px-3 py-1 text-xs font-semibold text-foreground">
                    Backend: {provider.mode === "vertex" ? "Google Cloud Vertex AI" : "Google AI Studio"}
                  </span>
                  <span
                    className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                      provider.liveApiSupported
                        ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-500"
                        : "border-amber-500/40 bg-amber-500/10 text-amber-500"
                    }`}
                  >
                    Gemini Live API: {provider.liveApiSupported ? "Ready" : "Needs GEMINI_API_KEY"}
                  </span>
                  {liveVoiceModel && (
                    <span className="rounded-full bg-surface-high border border-outline px-3 py-1 font-mono text-[11px] text-brand-muted">
                      Live: {liveVoiceModel}
                    </span>
                  )}
                </div>
              )}

              {!modelsLoaded ? (
                <p className="text-sm text-brand-muted">Loading Gemini models…</p>
              ) : (
                <div role="radiogroup" aria-label="AI model" className="grid gap-3">
                  {models.map((opt) => {
                    const selected = model === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        disabled={!opt.available}
                        onClick={() => chooseModel(opt.id)}
                        className={`touch-target flex items-start gap-4 rounded-2xl border p-4 text-left transition-colors disabled:cursor-not-allowed ${
                          selected
                            ? "border-brand-primary bg-brand-primary/8"
                            : "border-outline bg-surface-high/40 " +
                              (!opt.available ? "opacity-55" : "hover:border-brand-primary/60")
                        }`}
                      >
                        <span
                          aria-hidden
                          className={`mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${
                            selected ? "border-brand-primary" : "border-brand-muted/50"
                          }`}
                        >
                          {selected && <span className="h-2.5 w-2.5 rounded-full bg-brand-primary" />}
                        </span>
                        <span className="min-w-0">
                          <span className="flex flex-wrap items-center gap-2">
                            <span className="font-bold text-foreground">{opt.name}</span>
                            <span className="rounded-full bg-surface-high border border-outline px-2 py-0.5 font-mono text-[11px] font-semibold text-brand-primary">
                              {opt.model}
                            </span>
                            <span className="rounded-full bg-surface-variant px-2 py-0.5 text-[11px] font-semibold text-foreground">
                              {opt.badge}
                            </span>
                            {!opt.available && (
                              <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-bold text-amber-500">
                                Configure API key
                              </span>
                            )}
                          </span>
                          <span className="mt-1 block text-sm leading-6 text-brand-muted">{opt.description}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {modelMsg && (
                <p
                  role="status"
                  aria-live="polite"
                  className={`mt-4 text-sm font-semibold ${modelMsg.ok ? "text-emerald-500" : "text-red-500"}`}
                >
                  {modelMsg.text}
                </p>
              )}
            </motion.section>

            {/* Appearance */}
            <motion.section variants={rise} id="appearance" className={card} aria-labelledby="theme-h">
              <div id="theme-h">
                <SectionTitle title="Appearance">
                  Adaptive Google Material 3 theme across Doctor Bank AI.
                </SectionTitle>
              </div>
              <ThemeChoice />
            </motion.section>

            {/* Google Account Security */}
            <motion.section variants={rise} id="password" className={card} aria-labelledby="pw-h">
              <div id="pw-h">
                <SectionTitle title="Account &amp; Security" />
              </div>
              <p className="text-sm leading-7 text-brand-muted">
                Doctor Bank AI signs you in using official Google Identity Services tokens and never stores your Google password.
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <a
                  href="https://myaccount.google.com/signinoptions/password"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={primaryBtn}
                >
                  Manage Google Password ↗
                </a>
                <a
                  href="https://myaccount.google.com/security"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={ghostBtn}
                >
                  Google Security Checkup ↗
                </a>
              </div>
            </motion.section>

            {/* Delete Profile */}
            <motion.section
              variants={rise}
              id="delete-profile"
              className="rounded-3xl border border-red-500/40 bg-surface-container p-6 sm:p-8 shadow-lg shadow-black/5"
              aria-labelledby="del-h"
            >
              <div id="del-h">
                <SectionTitle title="Delete Profile" />
              </div>
              <p className="text-sm leading-7 text-brand-muted">
                Permanently delete your Doctor Bank AI profile, saved sessions, and uploaded PDF forms. This cannot be undone.
              </p>
              <button
                type="button"
                onClick={() => setDeleteOpen(true)}
                disabled={!account}
                className="touch-target mt-5 inline-flex items-center justify-center rounded-full bg-red-600 hover:bg-red-700 px-6 py-2.5 text-sm font-semibold text-white shadow-sm disabled:opacity-50"
              >
                Delete my profile
              </button>
            </motion.section>
          </div>
        </motion.div>
      </div>

      <AnimatePresence>
        {deleteOpen && account && <DeleteDialog email={account.email} onClose={() => setDeleteOpen(false)} />}
      </AnimatePresence>
    </div>
  );
}

const THEME_OPTIONS = [
  { id: "dark", name: "Dark", description: "Deep charcoal tonal surfaces inspired by Google AI Studio." },
  { id: "light", name: "Light", description: "Clean Material 3 daylight canvas with crisp contrast." },
  { id: "system", name: "System", description: "Automatically match your device light or dark preference." },
] as const;

const emptySubscribe = () => () => {};

function ThemeChoice() {
  const { theme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const [msg, setMsg] = useState("");

  const active = mounted ? theme ?? "dark" : null;

  const choose = (id: (typeof THEME_OPTIONS)[number]["id"]) => {
    setTheme(id);
    setMsg(`Theme updated to ${id}.`);
  };

  return (
    <>
      <div role="radiogroup" aria-label="Colour theme" className="grid gap-3 sm:grid-cols-3">
        {THEME_OPTIONS.map((opt) => {
          const selected = active === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => choose(opt.id)}
              className={`touch-target flex flex-col gap-2 rounded-2xl border p-4 text-left transition-colors ${
                selected
                  ? "border-brand-primary bg-brand-primary/8"
                  : "border-outline bg-surface-high/40 hover:border-brand-primary/60"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-foreground">{opt.name}</span>
                <span
                  aria-hidden
                  className={`flex h-4 w-4 items-center justify-center rounded-full border-2 ${
                    selected ? "border-brand-primary" : "border-brand-muted/50"
                  }`}
                >
                  {selected && <span className="h-2 w-2 rounded-full bg-brand-primary" />}
                </span>
              </div>
              <span className="text-xs leading-5 text-brand-muted">{opt.description}</span>
            </button>
          );
        })}
      </div>
      {msg && (
        <p role="status" aria-live="polite" className="mt-3 text-xs font-semibold text-emerald-500">
          {msg}
        </p>
      )}
    </>
  );
}

function DeleteDialog({ email, onClose }: { email: string; onClose: () => void }) {
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const matches = typed.trim().toLowerCase() === email.toLowerCase();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !busy && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [busy, onClose]);

  const confirmDelete = async () => {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/settings/account", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirmEmail: typed }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Could not delete your profile.");
      await signOut({ callbackUrl: "/" });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not delete your profile.");
      setBusy(false);
    }
  };

  return (
    <motion.div
      data-lenis-prevent
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onMouseDown={(e) => e.target === e.currentTarget && !busy && onClose()}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-title"
        initial={{ opacity: 0, y: 16, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 16, scale: 0.98 }}
        className="w-full max-w-md m3-card p-6 sm:p-8 shadow-2xl"
      >
        <h2 id="delete-title" className="text-xl font-extrabold text-foreground">
          Delete your profile?
        </h2>
        <p className="mt-2 text-sm leading-6 text-brand-muted">
          Everything linked to <strong className="break-all text-foreground">{email}</strong> will be deleted permanently. Type your email to confirm.
        </p>
        <input
          autoFocus
          type="email"
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          placeholder={email}
          disabled={busy}
          className="mt-5 w-full rounded-2xl border border-outline bg-surface-high px-4 py-3 text-sm text-foreground outline-none focus:border-red-500"
        />
        {error && <p role="alert" className="mt-3 text-sm font-semibold text-red-500">{error}</p>}
        <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} disabled={busy} className={ghostBtn}>
            Cancel
          </button>
          <button
            type="button"
            onClick={confirmDelete}
            disabled={!matches || busy}
            className="touch-target inline-flex items-center justify-center rounded-full bg-red-600 px-6 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
          >
            {busy ? "Deleting…" : "Delete forever"}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
