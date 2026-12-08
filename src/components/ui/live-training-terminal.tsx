"use client";

// LiveTrainingTerminal: a frosted card for a long-running job (ML training, a deploy, a batch). It answers
// two questions at a glance: "is it healthy?" and "when does it finish?". The verdict is one dot of light
// and a word; the numbers are neutral; sans labels; mono only on the raw output line, which is real stdout.
// Loops (the stall check, the finish countdown) run only while the card is on screen and the tab is visible.
//
//   const live = useSimulatedTraining();
//   <LiveTrainingTerminal live={live} />
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { useOnScreen, useReducedMotion } from "@/components/ui/charts/chart-kit";
import { cn } from "@/lib/cn";
import styles from "./live-training-terminal.module.css";

// ---------------------------------------------------------------- types
export type LiveTraining = {
  /** literal stdout / tqdm line, rendered verbatim under the bar */
  raw?: string;
  epoch?: number;
  totalEpochs?: number;
  /** percent within the current epoch, 0–100 */
  pct?: number;
  step?: number;
  totalSteps?: number;
  /** "mm:ss" elapsed within the epoch */
  elapsed?: string;
  /** "mm:ss" eta within the epoch */
  eta?: string;
  /** iterations per second */
  its?: number;
  loss?: number | string;
  lr?: number | string;
} | null;

const num = (v: unknown): number | null =>
  typeof v === "number" && Number.isFinite(v) ? v : null;

/** A duration a person would say: "2 d 4 h", "3 h 12 min", "4 min 10 s". */
export function formatDuration(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return "—";
  const d = Math.floor(sec / 86400);
  const h = Math.floor((sec % 86400) / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = Math.floor(sec % 60);
  if (d > 0) return `${d} d ${h} h`;
  if (h > 0) return `${h} h ${m} min`;
  return m > 0 ? `${m} min ${s} s` : `${s} s`;
}

const HEALTH = {
  diverging: { c: "var(--ds-red-700)", label: "Diverging" },
  healthy: { c: "var(--ds-green-700)", label: "Healthy" },
  paused: { c: "var(--ds-gray-700)", label: "Paused" },
  stalled: { c: "var(--ds-red-700)", label: "Stalled" },
  watch: { c: "var(--ds-amber-700)", label: "Watch" },
} as const;

// ---------------------------------------------------------------- component
export function LiveTrainingTerminal({
  className,
  live,
  host = "trainer@gpu0",
  itsTarget = "2–3",
  title,
}: {
  className?: string;
  live: LiveTraining;
  /** Where the job runs; the card's title when `title` is not given. */
  host?: string;
  /** The it/s range a healthy run keeps, e.g. "2–3". */
  itsTarget?: string;
  /** The run's name, e.g. "resnet-50 · run 14". */
  title?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const onScreen = useOnScreen(ref);
  const reduced = useReducedMotion();
  const paused = !live || live.epoch === undefined;
  const its = num(live?.its) ?? 0;
  const epoch = num(live?.epoch) ?? 0;
  const totalEpochs = num(live?.totalEpochs) ?? 0;
  const step = num(live?.step) ?? 0;
  const totalSteps = num(live?.totalSteps) ?? 0;
  const pct = num(live?.pct) ?? 0;
  const loss = num(live?.loss);

  // ---- loss history (drives the trend verdict)
  const [lossHist, setLossHist] = useState<number[]>([]);
  useEffect(() => {
    if (loss !== null) {
      // Streaming telemetry is an external event source; local history must
      // be updated when a new sample arrives.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setLossHist((h) => {
        const n = [...h, loss];
        return n.length > 56 ? n.slice(-56) : n;
      });
    }
  }, [loss]);

  // ---- loss change since the last sample
  const prevLoss = useRef<number | null>(null);
  const [lossDelta, setLossDelta] = useState(0);
  useEffect(() => {
    if (loss !== null && prevLoss.current !== null) setLossDelta(loss - prevLoss.current);
    if (loss !== null) prevLoss.current = loss;
  }, [loss]);

  // ---- liveness: a long-running panel must prove it isn't frozen (checked only while on screen)
  const lastUpdate = useRef(0);
  const [stale, setStale] = useState(false);
  useEffect(() => {
    lastUpdate.current = typeof performance !== "undefined" ? performance.now() : 0;
    // Resetting the liveness indicator is part of accepting a new telemetry
    // sample, not a derived render value.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setStale(false);
  }, [step, loss, its, onScreen]);
  useEffect(() => {
    if (paused || !onScreen) return;
    const id = setInterval(() => {
      const now = typeof performance !== "undefined" ? performance.now() : 0;
      setStale(now - lastUpdate.current > 3500);
    }, 1000);
    return () => clearInterval(id);
  }, [paused, onScreen]);

  // ---- finish estimate: re-synced to telemetry, counting down between samples while on screen
  const serverEta = useMemo(() => {
    if (paused || its <= 0 || totalSteps <= 0) return null;
    const stepsLeft = (totalEpochs - epoch - 1) * totalSteps + (totalSteps - step);
    return Math.max(0, stepsLeft) / its;
  }, [paused, its, totalEpochs, epoch, totalSteps, step]);
  const [eta, setEta] = useState<number | null>(serverEta);
  // This state deliberately follows server telemetry and then ticks locally
  // between samples so the countdown remains readable.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setEta(serverEta), [serverEta]);
  const etaActive = eta !== null && onScreen;
  useEffect(() => {
    if (!etaActive) return;
    const id = setInterval(() => setEta((e) => (e === null ? null : Math.max(0, e - 1))), 1000);
    return () => clearInterval(id);
  }, [etaActive]);

  // ---- health verdict (the one thing colour is allowed to say)
  const [lo, hi] = useMemo<[number | null, number | null]>(() => {
    const m = itsTarget.match(/([\d.]+)\s*[–-]\s*([\d.]+)/);
    return m ? [parseFloat(m[1]), parseFloat(m[2])] : [null, null];
  }, [itsTarget]);

  const itsOk = lo === null || hi === null || (its >= lo && its <= hi);
  const trendDown =
    lossHist.length >= 5 && lossHist[lossHist.length - 1] < lossHist[lossHist.length - 5];
  const diverging =
    (loss !== null && !Number.isFinite(loss)) ||
    (lossHist.length >= 6 && lossHist[lossHist.length - 1] > lossHist[0] * 1.03 && !trendDown);

  const health = paused
    ? HEALTH.paused
    : stale
      ? HEALTH.stalled
      : diverging
        ? HEALTH.diverging
        : !itsOk || (lossHist.length >= 5 && !trendDown)
          ? HEALTH.watch
          : HEALTH.healthy;

  const overallPct = totalEpochs > 0 ? ((epoch + pct / 100) / totalEpochs) * 100 : 0;
  // The displayed finish time is intentionally based on the current render
  // clock; it is a presentation-only estimate, not persisted state.
  // eslint-disable-next-line react-hooks/purity
  const finishAt = eta !== null ? new Date(Date.now() + eta * 1000) : null;
  const cleanRaw = live?.raw ? live.raw.replace(/\^\[?\[?[A-Z]|\^\[O[A-Z]/g, "").trim() : "";
  const delta = Math.abs(lossDelta) >= 0.0005 ? `${lossDelta < 0 ? "down" : "up"} ${Math.abs(lossDelta).toFixed(3)}` : "steady";

  return (
    <div
      className={cn(styles.card, "depth-surface frost", className)}
      data-paused={paused ? "" : undefined}
      ref={ref}
      style={{ "--c": health.c } as CSSProperties}
    >
      <div className={styles.head}>
        <b>{title ?? host}</b>
        <span className={styles.state} role="status">
          <span aria-hidden="true" className="light-dot" />
          {health.label}
        </span>
      </div>

      <dl className={styles.stats}>
        <div>
          <dt>Loss</dt>
          <dd>{loss !== null ? loss.toFixed(3) : "—"}</dd>
          <dd className={styles.small}>{loss !== null ? delta : "no data yet"}</dd>
        </div>
        <div>
          <dt>Speed</dt>
          <dd>{its.toFixed(1)} it/s</dd>
          <dd className={styles.small}>target {itsTarget}</dd>
        </div>
        <div>
          <dt>Finish</dt>
          <dd>{paused ? "Paused" : formatDuration(eta ?? 0)}</dd>
          <dd className={styles.small}>
            {finishAt
              ? finishAt.toLocaleString("en-US", { day: "numeric", hour: "2-digit", hourCycle: "h23", minute: "2-digit", month: "short" })
              : "—"}
          </dd>
        </div>
      </dl>

      <div
        aria-label="This epoch"
        aria-valuemax={100}
        aria-valuemin={0}
        aria-valuenow={Math.round(pct)}
        className={styles.bar}
        data-still={reduced ? "" : undefined}
        role="progressbar"
      >
        <i style={{ width: `${pct}%` }} />
      </div>
      <p className={styles.sub}>
        {paused
          ? "Idle"
          : `Epoch ${epoch.toLocaleString("en-US")} of ${totalEpochs ? totalEpochs.toLocaleString("en-US") : "—"} · step ${step} of ${totalSteps} · ${pct.toFixed(0)}% · ${overallPct.toFixed(1)}% of the run`}
      </p>

      {/* The raw output line is real stdout, so it stays mono. */}
      <div aria-label="Latest output" className={styles.out} role="log">
        {/* Runs of spaces (a tqdm bar's padding) shrink to one, so the useful end of the line stays in view. */}
        <span>{cleanRaw.replace(/ {2,}/g, " ") || "waiting for output…"}</span>
        {!paused && !reduced && onScreen ? <span aria-hidden="true" className={styles.caret} /> : null}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- demo driver
/**
 * Drives a LiveTrainingTerminal with no backend — emits realistic, smoothly-updating
 * telemetry (advancing steps/epochs, jittering it/s, decaying loss). For demos / catalogs.
 * Pass `running: false` (e.g. while the card is off screen) to hold it still.
 */
export function useSimulatedTraining(opts?: { totalEpochs?: number; totalSteps?: number; running?: boolean }): LiveTraining {
  const running = opts?.running ?? true;
  const totalEpochs = opts?.totalEpochs ?? 999;
  const totalSteps = opts?.totalSteps ?? 425;
  const [state, setState] = useState({ epoch: 2, step: 0, its: 2.1, loss: 0.42, t: 0 });

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setState((s) => {
        let step = s.step + 1;
        let epoch = s.epoch;
        if (step > totalSteps) {
          step = 1;
          epoch += 1;
        }
        // it/s wobbles around 2.1; loss decays with a little noise (deterministic-ish)
        const its = 2.1 + 0.18 * Math.sin(s.t / 3);
        const loss = Math.max(0.06, s.loss - 0.0009 + 0.0016 * Math.sin(s.t / 1.7));
        return { epoch, step, its, loss, t: s.t + 1 };
      });
    }, 700);
    return () => clearInterval(id);
  }, [totalSteps, running]);

  const { epoch, step, its, loss } = state;
  const pct = (step / totalSteps) * 100;
  const secLeftEpoch = (totalSteps - step) / its;
  const secElapsedEpoch = step / its;
  const mmss = (s: number) =>
    `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
  const bar = (() => {
    const w = 24,
      filled = Math.round((pct / 100) * w);
    return "█".repeat(filled) + " ".repeat(w - filled);
  })();
  return {
    epoch,
    totalEpochs,
    step,
    totalSteps,
    pct,
    its,
    loss,
    lr: "2.0e-04",
    elapsed: mmss(secElapsedEpoch),
    eta: mmss(secLeftEpoch),
    raw: `epoch ${epoch}/${totalEpochs}: ${pct.toFixed(0).padStart(3)}%|${bar}| ${step}/${totalSteps} [${mmss(secElapsedEpoch)}<${mmss(secLeftEpoch)}, ${its.toFixed(2)}it/s, loss=${loss.toFixed(3)}, lr=2.0e-04]`,
  };
}
