import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Head from "next/head";
import { track } from "@vercel/analytics";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  CircleDollarSign,
  Database,
  ExternalLink,
  Globe,
  Loader2,
  Lock,
  Play,
  RefreshCcw,
  Server,
  Shield,
  ShieldCheck,
  Sparkles,
  Terminal as TerminalIcon,
  TrendingUp,
  Unplug,
  Wallet,
  Zap,
  XCircle,
} from "lucide-react";

/* ────────────────────────────────────────────────────────────
   Types
──────────────────────────────────────────────────────────── */
type LogType   = "info" | "success" | "error" | "warn";
type QueryPhase = "idle" | "probe" | "challenge" | "settlement" | "retry" | "complete" | "failed";

interface TelemetryLog {
  id: string;
  timestamp: string;
  type: LogType;
  message: string;
}

interface ToastMessage {
  type: "success" | "error" | "info";
  text: string;
}

interface PremiumData {
  success: boolean;
  timestamp: string;
  ipfs: string;
  data: {
    asset: string;
    price: string;
    volume_24h: string;
    change_24h: string;
    recipient: string;
  };
}

/* ────────────────────────────────────────────────────────────
   Constants
──────────────────────────────────────────────────────────── */
const walletAddress = "GBMXRWVHM4JA3VPIB7BT25WMEKJQX4OXCWT5BZZGQWKLACUFKETZZ6CF";

const DATA_REGISTRY_ID    = "CDS4RRUV2YXAOL2IOOSJGTRGMUMOGU2XUVATOXNJIGTWOUVEC755PPNF";
const ACCESS_CONTROLLER_ID = "CCV4CVTUVNOFSFHTKBDZJ2P7AU3OSPVY4NRCJW4XQ4UYUO2PAFNENKUJ";

const resources = {
  premium_report_2026: {
    label: "USDC Liquidity Analysis",
    description: "Live-priced stablecoin index with settlement metadata.",
    ipfs: "ipfs://QmXoypizjW3WknFixtnd",
    icon: TrendingUp,
    tag: "MARKET",
  },
  telemetry_node_alpha: {
    label: "Node Alpha Diagnostics",
    description: "Validator response windows and facilitator health checks.",
    ipfs: "ipfs://QmNodeAlphaDiagnostics11235",
    icon: Activity,
    tag: "INFRA",
  },
  stellar_m2m_insights: {
    label: "M2M Economy Insights",
    description: "Machine-to-machine payment demand and registry volume.",
    ipfs: "ipfs://QmStellarM2MEconomy2026",
    icon: Globe,
    tag: "ECONOMY",
  },
} as const;

type ResourceId = keyof typeof resources;

const phaseSteps: Array<{ id: QueryPhase; label: string; detail: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: "probe",      label: "Probe",     detail: "Request without proof",    icon: Server },
  { id: "challenge",  label: "Challenge", detail: "Receive HTTP 402",         icon: Shield },
  { id: "settlement", label: "Settle",    detail: "Sign Stellar payment",     icon: Wallet },
  { id: "retry",      label: "Retry",     detail: "Attach payment proof",     icon: RefreshCcw },
  { id: "complete",   label: "Unlock",    detail: "Return paid data",         icon: CheckCircle2 },
];

const phaseCopy: Record<QueryPhase, string> = {
  idle:       "Ready",
  probe:      "Probing API",
  challenge:  "402 Challenge",
  settlement: "Signing payment",
  retry:      "Retrying with proof",
  complete:   "Unlocked",
  failed:     "Failed",
};

const wait = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));
const probeTimeoutMs = 3500;
const createLogId = () => globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).substring(2, 9);

/* ────────────────────────────────────────────────────────────
   Main Page
──────────────────────────────────────────────────────────── */
export default function Home() {
  const [walletConnected, setWalletConnected] = useState(true);
  const [simulateFailure, setSimulateFailure] = useState(false);
  const [selectedReport, setSelectedReport] = useState<ResourceId>("premium_report_2026");
  const [isLoading, setIsLoading] = useState(false);
  const [phase, setPhase] = useState<QueryPhase>("idle");
  const [premiumData, setPremiumData] = useState<PremiumData | null>(null);
  const [logs, setLogs] = useState<TelemetryLog[]>([]);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const logContainerRef = useRef<HTMLDivElement>(null);

  const selectedResource = resources[selectedReport];

  const shortWallet = useMemo(
    () => `${walletAddress.substring(0, 6)}…${walletAddress.slice(-4)}`,
    []
  );

  const phaseIndex = useMemo(
    () => phaseSteps.findIndex((s) => s.id === phase),
    [phase]
  );

  const addLog = useCallback((type: LogType, message: string) => {
    setLogs((prev) => [
      {
        id: createLogId(),
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
        type,
        message,
      },
      ...prev,
    ].slice(0, 30));
  }, []);

  const triggerToast = useCallback((type: ToastMessage["type"], text: string) => {
    setToast({ type, text });
    window.setTimeout(() => setToast(null), 4500);
  }, []);

  useEffect(() => {
    addLog("info", "Resource server online at /api/market-data.");
    addLog("info", "OpenZeppelin facilitator channel configured for stellar:testnet.");
    track("gateway_dashboard_opened");
  }, [addLog]);

  const probeProtectedResource = async () => {
    setPhase("probe");
    addLog("info", "→ GET /api/market-data — no payment proof attached.");
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), probeTimeoutMs);
    try {
      const response = await fetch("/api/market-data", {
        method: "GET",
        headers: { Accept: "application/json" },
        signal: controller.signal,
      });
      if (response.status === 402) {
        setPhase("challenge");
        addLog("warn", "← HTTP 402 Payment Required. Challenge is active.");
        return;
      }
      if (response.ok) {
        addLog("success", "← HTTP 200. Existing payment proof was accepted.");
        return;
      }
      addLog("warn", `← HTTP ${response.status}. Continuing demo settlement.`);
    } catch (error) {
      const msg =
        error instanceof DOMException && error.name === "AbortError"
          ? `Probe timed out after ${probeTimeoutMs / 1000}s`
          : error instanceof Error ? error.message : "Unknown network error";
      addLog("warn", `Probe could not complete: ${msg}`);
    } finally {
      window.clearTimeout(timeoutId);
    }
  };

  const handleQuery = async () => {
    if (!walletConnected) {
      track("gated_query_blocked", { reason: "wallet_disconnected" });
      triggerToast("error", "Connect your wallet before running a gated query.");
      addLog("error", "Query blocked — no wallet connected.");
      return;
    }
    setIsLoading(true);
    setPremiumData(null);
    track("gated_query_started", { resource: selectedReport });

    await probeProtectedResource();
    await wait(500);

    setPhase("settlement");
    addLog("info", "Preparing 0.01 USDC exact payment on stellar:testnet.");
    await wait(600);
    addLog("info", "Simulating wallet signature for the dashboard walkthrough.");
    await wait(700);

    if (simulateFailure) {
      setPhase("failed");
      track("gated_query_failed", { resource: selectedReport, reason: "simulated_insufficient_balance" });
      addLog("error", "✗ Transaction rejected: simulated insufficient USDC testnet balance.");
      triggerToast("error", "Payment failed. Add testnet USDC or disable failure mode.");
      setIsLoading(false);
      return;
    }

    addLog("success", "✓ Simulated transaction signed. No on-chain payment submitted by browser.");
    await wait(650);

    setPhase("retry");
    addLog("info", "→ Retrying resource fetch with settlement proof headers.");
    await wait(700);

    const mockData: PremiumData = {
      success: true,
      timestamp: new Date().toISOString(),
      ipfs: selectedResource.ipfs,
      data: {
        asset: "USDC",
        price: "0.01",
        volume_24h: "54,201,948",
        change_24h: "+0.02%",
        recipient: "GAAJFP5Q4U76HQXINWVS7STDQP75VLJIRDLY2MAOQ5A3BZ73QZ6NR7PI",
      },
    };

    setPremiumData(mockData);
    setPhase("complete");
    track("gated_query_completed", { resource: selectedReport, mode: "walkthrough" });
    addLog("success", `✓ ${selectedResource.label} unlocked in this dashboard simulation.`);
    triggerToast("success", "Payment walkthrough complete — resource unlocked!");
    setIsLoading(false);
  };

  const toggleWallet = () => {
    setWalletConnected((cur) => {
      const next = !cur;
      track("wallet_connection_changed", { connected: next });
      addLog("info", next ? `Wallet connected: ${shortWallet}` : "Wallet disconnected.");
      triggerToast("info", next ? "Wallet connected" : "Wallet disconnected");
      return next;
    });
  };

  const resetSession = () => {
    setPremiumData(null);
    setPhase("idle");
    setLogs([]);
    track("gateway_session_reset");
    triggerToast("info", "Session cleared");
  };

  /* ── Render ──────────────────────────────────────────── */
  return (
    <div className="relative min-h-screen bg-[#040812] text-slate-100 overflow-x-hidden">
      <Head>
        <title>x402 Gateway — Stellar Pay-Per-Request</title>
        <meta name="description" content="A Stellar testnet control room for x402 pay-per-request resource access via Soroban smart contracts." />
        <link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='12' fill='%236366f1'/%3E%3Ccircle cx='32' cy='28' r='12' fill='none' stroke='%23fff' stroke-width='3'/%3E%3Cpath d='M20 40 Q32 52 44 40' fill='none' stroke='%2334d399' stroke-width='3' stroke-linecap='round'/%3E%3C/svg%3E" />
      </Head>

      {/* Grid background */}
      <div className="fixed inset-0 bg-grid pointer-events-none" aria-hidden />
      {/* Hero radial glow */}
      <div className="fixed inset-x-0 top-0 h-[70vh] hero-glow pointer-events-none" aria-hidden />

      {/* ── Toast ───────────────────────────────────────── */}
      {toast && (
        <div
          role="alert"
          className={`fixed right-4 top-4 z-[100] flex items-center gap-3 rounded-2xl border px-5 py-3.5 text-sm font-semibold shadow-2xl backdrop-blur-xl slide-up
            ${toast.type === "success" ? "bg-neon/10 border-neon/40 text-neon-light" :
              toast.type === "error"   ? "bg-ember/10 border-ember/40 text-[#fb7185]" :
                                         "glass border-white/10 text-slate-200"}`}
        >
          {toast.type === "success" && <CheckCircle2 className="h-4 w-4 shrink-0" />}
          {toast.type === "error"   && <XCircle      className="h-4 w-4 shrink-0" />}
          {toast.type === "info"    && <Activity      className="h-4 w-4 shrink-0 text-[#818cf8]" />}
          {toast.text}
        </div>
      )}

      {/* ── Navbar ──────────────────────────────────────── */}
      <header className="sticky top-0 z-40 glass border-b border-white/[0.06] backdrop-blur-2xl">
        <nav className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-4 px-4 md:px-6">
          {/* Logo */}
          <a href="#" className="flex items-center gap-3 min-w-0">
            <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#6366f1] to-[#4f46e5] shadow-lg shadow-[rgba(99,102,241,0.4)]">
              <Zap className="h-5 w-5 text-white" />
            </div>
            <div className="min-w-0">
              <span className="block text-sm font-bold text-white leading-none">x402 Gateway</span>
              <span className="block text-[10px] text-slate-500 leading-none mt-0.5 font-mono">stellar:testnet</span>
            </div>
          </a>

          {/* Nav links */}
          <div className="hidden items-center gap-1 md:flex">
            {["Controller", "Registry", "Telemetry", "Contracts"].map((item) => (
              <a
                key={item}
                href={`#${item.toLowerCase()}`}
                className="rounded-lg px-3 py-1.5 text-sm text-slate-400 transition-all hover:bg-white/[0.06] hover:text-slate-200"
              >
                {item}
              </a>
            ))}
          </div>

          {/* Right actions */}
          <div className="flex items-center gap-2">
            {/* Live badge */}
            <div className="hidden sm:flex items-center gap-1.5 rounded-full bg-neon/10 border border-neon/30 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-[#34d399]">
              <span className="pulse-dot relative h-1.5 w-1.5 rounded-full bg-[#34d399]" />
              Live
            </div>

            {/* Wallet button */}
            <button
              onClick={toggleWallet}
              className={`inline-flex h-9 items-center gap-2 rounded-xl border px-3.5 text-xs font-bold transition-all
                ${walletConnected
                  ? "bg-[#6366f1]/20 border-[#6366f1]/50 text-[#818cf8] hover:bg-[#6366f1]/30"
                  : "bg-white/[0.04] border-white/10 text-slate-400 hover:border-white/20 hover:text-slate-300"}`}
            >
              <Wallet className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{walletConnected ? shortWallet : "Connect"}</span>
            </button>
          </div>
        </nav>
      </header>

      <main className="mx-auto w-full max-w-7xl px-4 py-10 md:px-6 grid gap-10">

        {/* ── Hero ────────────────────────────────────────── */}
        <section className="slide-up grid gap-6 lg:grid-cols-[1fr_380px] lg:items-center">
          <div>
            <div className="badge badge-plasma mb-5">
              <Sparkles className="h-3 w-3" />
              Soroban Smart Contracts · Stellar Testnet
            </div>
            <h1 className="text-4xl font-bold leading-[1.08] tracking-tight md:text-6xl xl:text-7xl">
              <span className="block text-white">Pay-per-request.</span>
              <span className="gradient-text block">No middlemen.</span>
              <span className="block text-white">Pure protocol.</span>
            </h1>
            <p className="mt-6 max-w-xl text-base leading-relaxed text-slate-400 md:text-lg">
              HTTP&nbsp;402 gateway on Stellar testnet — atomic Soroban contract payment
              and registry access verified by the OpenZeppelin facilitator.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a
                href="#controller"
                className="btn-plasma inline-flex h-11 items-center gap-2 rounded-xl px-6 text-sm"
              >
                <Play className="h-4 w-4 fill-current" />
                Try the demo
              </a>
              <a
                href="#contracts"
                className="btn-ghost inline-flex h-11 items-center gap-2 rounded-xl px-5 text-sm"
              >
                <Database className="h-4 w-4" />
                View contracts
              </a>
            </div>
          </div>

          {/* Live stats card */}
          <div className="slide-up slide-up-delay-2 glass rounded-3xl p-6 border-white/[0.08]">
            <div className="mb-4 flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-widest text-slate-500">Live Network Stats</span>
              <span className="h-2 w-2 rounded-full bg-[#34d399] animate-pulse" />
            </div>
            <div className="grid gap-3">
              <StatCard icon={CircleDollarSign} label="Cost per request" value="0.01 USDC" glow="plasma" />
              <StatCard icon={Server}           label="Protected route"  value="/api/market-data" glow="gold" />
              <StatCard icon={ShieldCheck}      label="Current phase"    value={phaseCopy[phase]} glow={phase === "complete" ? "neon" : phase === "failed" ? "ember" : "plasma"} />
            </div>
          </div>
        </section>

        {/* ── Phase Rail ──────────────────────────────────── */}
        <PhaseRail phase={phase} phaseIndex={phaseIndex} />

        {/* ── Main Grid ───────────────────────────────────── */}
        <section className="grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(300px,1fr)]">
          <div className="grid gap-6">

            {/* ── Query Controller ────────────────────────── */}
            <section
              id="controller"
              className="glass rounded-3xl p-6 md:p-8 slide-up slide-up-delay-1"
              style={{ border: "1px solid rgba(99,102,241,0.2)" }}
            >
              <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <div className="badge badge-plasma mb-2">
                    <Zap className="h-3 w-3" />
                    Controller
                  </div>
                  <h2 className="text-2xl font-bold text-white">Query Controller</h2>
                  <p className="mt-1 text-sm text-slate-400">
                    Choose a protected resource and run the full x402 negotiation flow.
                  </p>
                </div>
                <button
                  onClick={resetSession}
                  className="btn-ghost inline-flex h-9 shrink-0 items-center gap-2 rounded-xl px-4 text-sm"
                >
                  <RefreshCcw className="h-3.5 w-3.5" />
                  Reset
                </button>
              </div>

              {/* Resource selector — card grid */}
              <div className="mb-6">
                <p className="mb-3 text-xs font-bold uppercase tracking-widest text-slate-500">
                  Select premium resource
                </p>
                <div className="grid gap-2 sm:grid-cols-3">
                  {(Object.entries(resources) as [ResourceId, typeof resources[ResourceId]][]).map(([id, res]) => {
                    const Icon = res.icon;
                    const isSelected = selectedReport === id;
                    return (
                      <button
                        key={id}
                        onClick={() => {
                          setSelectedReport(id);
                          track("resource_selected", { resource: id });
                          addLog("info", `Target resource changed to ${res.label}.`);
                        }}
                        className={`resource-card rounded-2xl p-4 text-left transition-all ${isSelected ? "selected" : ""}`}
                      >
                        <div className="mb-2 flex items-center justify-between">
                          <Icon className={`h-4 w-4 ${isSelected ? "text-[#818cf8]" : "text-slate-500"}`} />
                          <span className={`badge text-[9px] px-1.5 py-0.5 ${isSelected ? "badge-plasma" : "bg-white/[0.05] border-white/10 text-slate-500"}`}>
                            {res.tag}
                          </span>
                        </div>
                        <div className={`text-xs font-bold leading-tight ${isSelected ? "text-[#c7d2fe]" : "text-slate-300"}`}>
                          {res.label}
                        </div>
                        <div className="mt-1 text-[10px] text-slate-500 leading-snug">
                          {res.description}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <button
                  type="button"
                  role="switch"
                  aria-checked={simulateFailure}
                  onClick={() => setSimulateFailure((v) => !v)}
                  className="flex items-center gap-3 text-left"
                >
                  <div
                    className={`relative h-5 w-9 rounded-full transition-colors ${simulateFailure ? "bg-[#f43f5e]" : "bg-white/10"}`}
                  >
                    <span
                      className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${simulateFailure ? "translate-x-4" : "translate-x-0.5"}`}
                    />
                  </div>
                  <span className="text-sm text-slate-400">
                    Simulate <span className="text-[#fb7185] font-semibold">payment failure</span>
                  </span>
                </button>

                <div className="flex items-center gap-2">
                  {walletConnected ? (
                    <CheckCircle2 className="h-4 w-4 text-[#34d399]" />
                  ) : (
                    <Unplug className="h-4 w-4 text-[#fb7185]" />
                  )}
                  <span className={`text-sm font-semibold ${walletConnected ? "text-[#34d399]" : "text-[#fb7185]"}`}>
                    {walletConnected ? "Wallet ready" : "Wallet disconnected"}
                  </span>
                </div>
              </div>

              {/* CTA button */}
              <button
                onClick={handleQuery}
                disabled={isLoading}
                className="btn-plasma mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl text-sm"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {phaseCopy[phase]}…
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4 fill-current" />
                    Trigger Gated Query
                    <ChevronRight className="h-4 w-4 opacity-60" />
                  </>
                )}
              </button>
            </section>

            {/* ── Registry Result ─────────────────────────── */}
            <section
              id="registry"
              className="relative overflow-hidden rounded-3xl p-6 md:p-8 slide-up slide-up-delay-2"
              style={{
                background: "linear-gradient(135deg, rgba(4,8,18,0.95) 0%, rgba(10,16,32,0.95) 100%)",
                border: "1px solid rgba(255,255,255,0.07)",
              }}
            >
              {/* Top accent line */}
              <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#6366f1] to-transparent opacity-60" />

              <div className="mb-6 flex items-start justify-between gap-4">
                <div>
                  <div className="badge badge-gold mb-2">
                    <Database className="h-3 w-3" />
                    Registry Result
                  </div>
                  <h2 className="text-2xl font-bold text-white">Paid Payload</h2>
                  <p className="mt-1 text-sm text-slate-500">Simulated paid response with content reference and market fields.</p>
                </div>
                <Database className="h-5 w-5 text-[#fbbf24] shrink-0 mt-1" />
              </div>

              {/* States */}
              {!premiumData && !isLoading && (
                <div className="flex min-h-[200px] flex-col items-center justify-center gap-4 rounded-2xl border border-dashed border-white/[0.08] bg-white/[0.02] p-8 text-center">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/[0.05] border border-white/[0.08]">
                    <Lock className="h-6 w-6 text-slate-500" />
                  </div>
                  <div>
                    <p className="font-bold text-slate-300">Premium resource locked</p>
                    <p className="mt-1.5 max-w-xs text-sm text-slate-600 leading-relaxed">
                      Run a gated query to complete the x402 payment and unlock the selected record.
                    </p>
                  </div>
                </div>
              )}

              {isLoading && (
                <div className="flex min-h-[200px] flex-col items-center justify-center gap-4 rounded-2xl border border-[#6366f1]/20 bg-[#6366f1]/[0.04] p-8 text-center">
                  <div className="relative flex h-14 w-14 items-center justify-center">
                    <div className="absolute inset-0 rounded-2xl border border-[#6366f1]/30 animate-ping" />
                    <Loader2 className="h-7 w-7 animate-spin text-[#818cf8]" />
                  </div>
                  <div>
                    <p className="font-bold text-[#c7d2fe]">{phaseCopy[phase]}</p>
                    <p className="mt-1.5 text-sm text-slate-500">Walking through facilitator verification and paid retry…</p>
                  </div>
                </div>
              )}

              {premiumData && !isLoading && (
                <div className="unlock-reveal grid gap-4">
                  {/* Success banner */}
                  <div className="flex items-center justify-between rounded-2xl border border-[#34d399]/25 bg-[#10b981]/[0.08] px-5 py-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#10b981]/20">
                        <CheckCircle2 className="h-4 w-4 text-[#34d399]" />
                      </div>
                      <div>
                        <span className="block text-[11px] font-bold uppercase tracking-widest text-[#34d399]">Unlocked</span>
                        <span className="text-sm font-semibold text-white">{selectedResource.label}</span>
                      </div>
                    </div>
                    <span className="font-mono text-[11px] text-slate-500">
                      {premiumData.timestamp.substring(11, 19)} UTC
                    </span>
                  </div>

                  {/* IPFS reference */}
                  <div className="rounded-2xl border border-white/[0.06] bg-white/[0.03] p-4">
                    <p className="mb-1.5 text-[10px] font-bold uppercase tracking-widest text-slate-600">Content Reference</p>
                    <p className="break-all font-mono text-sm text-[#fbbf24]">{premiumData.ipfs}</p>
                  </div>

                  {/* Data stats */}
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <DataStat label="Asset"      value={premiumData.data.asset}            />
                    <DataStat label="Index"      value={`$${premiumData.data.price}`}       accent="gold" />
                    <DataStat label="24h Volume" value={`$${premiumData.data.volume_24h}`} />
                    <DataStat label="24h Change" value={premiumData.data.change_24h}        accent="neon" />
                  </div>

                  {/* Recipient */}
                  <div className="rounded-2xl border border-white/[0.06] bg-white/[0.03] p-4">
                    <p className="mb-1.5 text-[10px] font-bold uppercase tracking-widest text-slate-600">Payment Recipient</p>
                    <p className="break-all font-mono text-xs text-slate-300">{premiumData.data.recipient}</p>
                  </div>
                </div>
              )}
            </section>
          </div>

          {/* ── Telemetry Terminal ─────────────────────────── */}
          <aside
            id="telemetry"
            className="slide-up slide-up-delay-3 flex flex-col rounded-3xl overflow-hidden border border-white/[0.07] lg:sticky lg:top-20 lg:self-start"
            style={{ maxHeight: "calc(100vh - 100px)" }}
          >
            {/* Terminal title bar */}
            <div className="flex items-center justify-between gap-3 border-b border-white/[0.07] bg-[#0a1020] px-5 py-3 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="flex gap-1.5">
                  <span className="h-3 w-3 rounded-full bg-[#f43f5e]" />
                  <span className="h-3 w-3 rounded-full bg-[#fbbf24]" />
                  <span className="h-3 w-3 rounded-full bg-[#34d399]" />
                </div>
                <span className="font-mono text-[11px] text-slate-500">x402-telemetry — zsh</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-[10px] text-slate-600">{logs.length} events</span>
                <TerminalIcon className="h-3.5 w-3.5 text-[#6366f1]" />
              </div>
            </div>

            {/* Terminal body */}
            <div
              ref={logContainerRef}
              className="terminal-body flex-1 overflow-y-auto p-4 min-h-[300px]"
            >
              {logs.length === 0 ? (
                <div className="flex h-full min-h-[240px] flex-col items-center justify-center gap-3 text-center">
                  <TerminalIcon className="h-8 w-8 text-[#1a2e1a]" />
                  <p className="text-[#1a3a1a] text-sm">Awaiting events…</p>
                  <span className="terminal-cursor" />
                </div>
              ) : (
                <div className="space-y-1">
                  {logs.map((log) => (
                    <TerminalLine key={log.id} log={log} />
                  ))}
                  <div className="flex items-center gap-1 mt-2">
                    <span className="text-[#34d399] text-xs font-mono">$</span>
                    <span className="terminal-cursor" />
                  </div>
                </div>
              )}
            </div>
          </aside>
        </section>

        {/* ── How It Works ────────────────────────────────── */}
        <section className="slide-up slide-up-delay-4">
          <div className="mb-6 text-center">
            <div className="badge badge-plasma mx-auto mb-3">
              <Sparkles className="h-3 w-3" />
              Protocol Flow
            </div>
            <h2 className="text-2xl font-bold text-white md:text-3xl">How x402 works</h2>
            <p className="mt-2 text-slate-500">Three steps, fully on-chain settlement.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <FlowStep
              step={1}
              icon={Server}
              title="Probe"
              text="The client asks for /api/market-data without payment proof. The server returns HTTP 402 with the Stellar USDC payment requirement."
              color="plasma"
            />
            <FlowStep
              step={2}
              icon={Wallet}
              title="Settle"
              text="The x402 challenge defines the exact payment: 0.01 USDC on stellar:testnet. The client signs and submits the transaction."
              color="gold"
            />
            <FlowStep
              step={3}
              icon={CheckCircle2}
              title="Unlock"
              text="The client retries with proof headers. The OpenZeppelin facilitator verifies on-chain, and the protected payload is released."
              color="neon"
            />
          </div>
        </section>

        {/* ── Deployed Contracts ──────────────────────────── */}
        <section id="contracts" className="slide-up slide-up-delay-5">
          <div className="glass rounded-3xl p-6 md:p-8" style={{ border: "1px solid rgba(99,102,241,0.2)" }}>
            {/* Top line */}
            <div className="absolute inset-x-8 -mt-px h-px bg-gradient-to-r from-transparent via-[#6366f1] to-transparent opacity-40" />
            <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="badge badge-neon mb-2">
                  <CheckCircle2 className="h-3 w-3" />
                  Live on Testnet
                </div>
                <h2 className="text-2xl font-bold text-white">Deployed Contracts</h2>
                <p className="mt-1 text-sm text-slate-400">
                  Both Soroban contracts are deployed and authorised on Stellar testnet.
                </p>
              </div>
              <Shield className="h-8 w-8 text-[#6366f1] opacity-60 shrink-0" />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <ContractCard
                name="DataRegistry"
                id={DATA_REGISTRY_ID}
                txHash="8de0face473bbe473c1e5ca0a293390b9abe8b4afa01d103e72fed9a72107a9b"
                description="Admin-controlled data registry with persistent record storage and TTL extension."
              />
              <ContractCard
                name="AccessController"
                id={ACCESS_CONTROLLER_ID}
                txHash="eb902700946ecc785c5a248a5001cb064caa2be700f4dc174b2e25f851ab359b"
                description="Fixed-price atomic payment contract. Token transfer and registry lookup are atomic."
              />
            </div>

            {/* Facilitator info */}
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <InfoChip label="Network" value="stellar:testnet" />
              <InfoChip label="USDC Issuer" value="GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5" mono />
              <InfoChip label="Facilitator" value="OpenZeppelin x402 Testnet" />
            </div>
          </div>
        </section>
      </main>

      {/* ── Footer ──────────────────────────────────────────── */}
      <footer className="mt-10 border-t border-white/[0.06] bg-[#040812]">
        <div className="mx-auto max-w-7xl px-4 py-10 md:px-6">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#6366f1] to-[#4f46e5]">
                <Zap className="h-4 w-4 text-white" />
              </div>
              <div>
                <span className="block text-sm font-bold text-white">x402 Gateway</span>
                <span className="block text-[11px] text-slate-600">Stellar Testnet Console</span>
              </div>
            </div>
            <div className="flex flex-wrap gap-3">
              <a
                href={`https://stellar.expert/explorer/testnet/contract/${DATA_REGISTRY_ID}`}
                target="_blank"
                rel="noopener noreferrer"
                className="badge badge-plasma hover:opacity-80 transition-opacity"
              >
                <Database className="h-2.5 w-2.5" />
                DataRegistry
                <ExternalLink className="h-2.5 w-2.5 opacity-60" />
              </a>
              <a
                href={`https://stellar.expert/explorer/testnet/contract/${ACCESS_CONTROLLER_ID}`}
                target="_blank"
                rel="noopener noreferrer"
                className="badge badge-neon hover:opacity-80 transition-opacity"
              >
                <Shield className="h-2.5 w-2.5" />
                AccessController
                <ExternalLink className="h-2.5 w-2.5 opacity-60" />
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

/* ────────────────────────────────────────────────────────────
   Sub-components
──────────────────────────────────────────────────────────── */

function PhaseRail({ phase, phaseIndex }: { phase: QueryPhase; phaseIndex: number }) {
  return (
    <section aria-label="x402 handshake progress" className="slide-up slide-up-delay-1">
      <div className="glass rounded-3xl p-5 border-white/[0.07]">
        {/* Mobile: vertical list */}
        <div className="flex flex-col gap-2 sm:hidden">
          {phaseSteps.map((step, index) => {
            const isComplete = phase === "complete" || (phaseIndex > -1 && index < phaseIndex);
            const isCurrent  = step.id === phase;
            const isFailed   = phase === "failed" && index === 2;
            const Icon       = step.icon;
            return (
              <div
                key={step.id}
                className={`flex items-center gap-3 rounded-2xl border px-4 py-2.5 transition-all
                  ${isFailed  ? "border-[#f43f5e]/40 bg-[#f43f5e]/10" :
                    isCurrent ? "border-[#6366f1]/50 bg-[#6366f1]/10" :
                    isComplete ? "border-[#10b981]/35 bg-[#10b981]/08" :
                                 "border-white/[0.05] bg-white/[0.02]"}`}
              >
                <Icon className={`h-4 w-4 shrink-0
                  ${isFailed ? "text-[#fb7185]" : isCurrent ? "text-[#818cf8]" : isComplete ? "text-[#34d399]" : "text-slate-600"}`} />
                <div className="min-w-0 flex-1">
                  <span className={`text-xs font-bold uppercase tracking-widest
                    ${isFailed ? "text-[#fb7185]" : isCurrent ? "text-[#c7d2fe]" : isComplete ? "text-[#34d399]" : "text-slate-600"}`}>
                    {step.label}
                  </span>
                  <span className="ml-2 text-xs text-slate-500">{step.detail}</span>
                </div>
                <span className={`h-2 w-2 rounded-full shrink-0
                  ${isFailed ? "bg-[#f43f5e]" : isCurrent ? "bg-[#6366f1] animate-pulse" : isComplete ? "bg-[#10b981]" : "bg-slate-700"}`} />
              </div>
            );
          })}
        </div>

        {/* Desktop: horizontal stepper */}
        <div className="hidden sm:flex items-center gap-2">
          {phaseSteps.map((step, index) => {
            const isComplete = phase === "complete" || (phaseIndex > -1 && index < phaseIndex);
            const isCurrent  = step.id === phase;
            const isFailed   = phase === "failed" && index === 2;
            const Icon       = step.icon;
            const isLast     = index === phaseSteps.length - 1;

            return (
              <React.Fragment key={step.id}>
                <div
                  className={`flex min-w-0 flex-1 flex-col items-center gap-2 rounded-2xl border px-3 py-3.5 transition-all text-center
                    ${isFailed  ? "border-[#f43f5e]/40 bg-[#f43f5e]/08" :
                      isCurrent ? "border-[#6366f1]/50 bg-[#6366f1]/10 shadow-[0_0_20px_rgba(99,102,241,0.15)]" :
                      isComplete ? "border-[#10b981]/35 bg-[#10b981]/06" :
                                   "border-white/[0.05] bg-white/[0.02]"}`}
                >
                  <div className={`flex h-7 w-7 items-center justify-center rounded-xl
                    ${isFailed  ? "bg-[#f43f5e]/20" :
                      isCurrent ? "bg-[#6366f1]/25" :
                      isComplete ? "bg-[#10b981]/20" : "bg-white/[0.05]"}`}
                  >
                    <Icon className={`h-3.5 w-3.5
                      ${isFailed ? "text-[#fb7185]" : isCurrent ? "text-[#818cf8]" : isComplete ? "text-[#34d399]" : "text-slate-600"}`} />
                  </div>
                  <div>
                    <p className={`text-[10px] font-bold uppercase tracking-widest leading-none
                      ${isFailed ? "text-[#fb7185]" : isCurrent ? "text-[#818cf8]" : isComplete ? "text-[#34d399]" : "text-slate-500"}`}>
                      {step.label}
                    </p>
                    <p className="mt-0.5 text-[10px] text-slate-600 leading-none">{step.detail}</p>
                  </div>
                </div>
                {!isLast && (
                  <div className={`h-px w-4 shrink-0 rounded transition-all
                    ${isComplete ? "bg-[#10b981]" : isCurrent ? "bg-[#6366f1] animate-pulse" : "bg-white/[0.07]"}`} />
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  glow,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  glow?: "plasma" | "neon" | "ember" | "gold";
}) {
  const glowColors: Record<string, string> = {
    plasma: "rgba(99,102,241,0.12)",
    neon:   "rgba(16,185,129,0.12)",
    ember:  "rgba(244,63,94,0.12)",
    gold:   "rgba(251,191,36,0.12)",
  };
  const textColors: Record<string, string> = {
    plasma: "#818cf8",
    neon:   "#34d399",
    ember:  "#fb7185",
    gold:   "#fcd34d",
  };

  const iconColor = glow ? textColors[glow] : "#64748b";
  const valueColor = glow ? textColors[glow] : "#e2e8f0";

  return (
    <div
      className="flex items-center gap-3 rounded-2xl border border-white/[0.07] p-3"
      style={{ background: glow ? glowColors[glow] : "rgba(255,255,255,0.03)" }}
    >
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/[0.06]" style={{ color: iconColor }}>
        <Icon className="h-4 w-4" />
      </div>
      <div className="min-w-0">
        <p className="text-[10px] font-bold uppercase tracking-widest text-slate-600 truncate">{label}</p>
        <p className="stat-value mt-0.5 text-sm font-bold truncate" style={{ color: valueColor }}>
          {value}
        </p>
      </div>
    </div>
  );
}

function DataStat({ label, value, accent }: { label: string; value: string; accent?: "gold" | "neon" }) {
  return (
    <div className="rounded-2xl border border-white/[0.06] bg-white/[0.03] p-3.5">
      <p className="text-[10px] font-bold uppercase tracking-widest text-slate-600">{label}</p>
      <p className={`stat-value mt-1.5 text-sm font-bold
        ${accent === "gold" ? "text-[#fcd34d]" : accent === "neon" ? "text-[#34d399]" : "text-slate-200"}`}>
        {value}
      </p>
    </div>
  );
}

function TerminalLine({ log }: { log: TelemetryLog }) {
  const prefixColor: Record<LogType, string> = {
    success: "#34d399",
    error:   "#f43f5e",
    warn:    "#fbbf24",
    info:    "#6366f1",
  };
  const prefix: Record<LogType, string> = {
    success: "✓",
    error:   "✗",
    warn:    "⚠",
    info:    "›",
  };

  return (
    <div className="flex gap-2 leading-relaxed">
      <span className="shrink-0 text-[#1a3a2a] text-[11px]">{log.timestamp}</span>
      <span className="shrink-0 text-[11px] font-bold" style={{ color: prefixColor[log.type] }}>
        {prefix[log.type]}
      </span>
      <span className="text-[11px]" style={{ color: log.type === "error" ? "#fb7185" : log.type === "warn" ? "#fbbf24" : log.type === "success" ? "#6ee7b7" : "#4ade80" }}>
        {log.message}
      </span>
    </div>
  );
}

function FlowStep({
  step,
  icon: Icon,
  title,
  text,
  color,
}: {
  step: number;
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  text: string;
  color: "plasma" | "gold" | "neon";
}) {
  const colors = {
    plasma: { bg: "rgba(99,102,241,0.12)", border: "rgba(99,102,241,0.3)",  icon: "#818cf8", num: "#818cf8"  },
    gold:   { bg: "rgba(251,191,36,0.10)", border: "rgba(251,191,36,0.3)",   icon: "#fcd34d", num: "#fcd34d"  },
    neon:   { bg: "rgba(16,185,129,0.10)", border: "rgba(16,185,129,0.28)",  icon: "#34d399", num: "#34d399"  },
  };
  const c = colors[color];

  return (
    <div
      className="glass-hover rounded-3xl border p-6 transition-all"
      style={{ background: c.bg, borderColor: c.border }}
    >
      <div className="mb-4 flex items-center gap-3">
        <div
          className="flex h-10 w-10 items-center justify-center rounded-2xl"
          style={{ background: "rgba(255,255,255,0.06)", border: `1px solid ${c.border}`, color: c.icon }}
        >
          <Icon className="h-5 w-5" />
        </div>
        <span
          className="font-mono text-3xl font-bold opacity-20"
          style={{ color: c.num }}
        >
          0{step}
        </span>
      </div>
      <h3 className="mb-2 text-base font-bold text-white">{title}</h3>
      <p className="text-sm text-slate-500 leading-relaxed">{text}</p>
    </div>
  );
}

function ContractCard({
  name,
  id,
  txHash,
  description,
}: {
  name: string;
  id: string;
  txHash: string;
  description: string;
}) {
  const shortId   = `${id.substring(0, 8)}…${id.slice(-6)}`;
  const shortTx   = `${txHash.substring(0, 10)}…${txHash.slice(-6)}`;

  return (
    <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-5 hover:border-[#6366f1]/30 hover:bg-[#6366f1]/[0.04] transition-all">
      <div className="mb-3 flex items-start justify-between gap-2">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-[#818cf8]">{name}</p>
          <p className="mt-1 text-[11px] text-slate-500 leading-snug">{description}</p>
        </div>
        <CheckCircle2 className="h-4 w-4 text-[#34d399] shrink-0 mt-0.5" />
      </div>
      <div className="space-y-2">
        <div className="flex items-center justify-between rounded-xl bg-black/30 border border-white/[0.05] px-3 py-2">
          <span className="text-[10px] text-slate-600 uppercase tracking-wider">Contract ID</span>
          <a
            href={`https://stellar.expert/explorer/testnet/contract/${id}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1 font-mono text-[11px] text-[#818cf8] hover:text-[#c7d2fe] transition-colors"
          >
            {shortId}
            <ExternalLink className="h-2.5 w-2.5 opacity-60" />
          </a>
        </div>
        <div className="flex items-center justify-between rounded-xl bg-black/30 border border-white/[0.05] px-3 py-2">
          <span className="text-[10px] text-slate-600 uppercase tracking-wider">Deploy Txn</span>
          <a
            href={`https://stellar.expert/explorer/testnet/tx/${txHash}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1 font-mono text-[11px] text-[#34d399] hover:text-[#6ee7b7] transition-colors"
          >
            {shortTx}
            <ExternalLink className="h-2.5 w-2.5 opacity-60" />
          </a>
        </div>
      </div>
    </div>
  );
}

function InfoChip({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="rounded-2xl border border-white/[0.06] bg-white/[0.02] p-4">
      <p className="mb-1 text-[10px] font-bold uppercase tracking-widest text-slate-600">{label}</p>
      <p className={`text-xs text-slate-300 leading-relaxed break-all ${mono ? "font-mono" : "font-semibold"}`}>{value}</p>
    </div>
  );
}
