"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { BellRing, X } from "lucide-react";
import { ALERTS, FIELDS, type AlertDef } from "@/config";
import { useNow } from "@/components/station/NowProvider";
import { useStation } from "@/components/station/StationProvider";
import { effectiveRule, INITIAL_ALERT_STATE, ruleProblem, stepAlert, type AlertState } from "@/lib/alerts";
import { isBool, isRecord, load, save } from "@/lib/client/storage";
import { formatValue } from "@/lib/format";

export interface AlertLogEntry {
  id: string;
  at: number;
  node: string;
  alertId: string;
  type: "fired" | "released";
  value: number;
  noSeparation: boolean;
}

type Override = { trigger: number; release: number };

interface AlertsContextValue {
  defs: AlertDef[];
  overrides: Record<string, Override>;
  setOverride: (id: string, o: Override | null) => void;
  noSeparation: boolean;
  setNoSeparation: (v: boolean) => void;
  states: Record<string, AlertState>;
  log: AlertLogEntry[];
  clearLog: () => void;
}

const AlertsContext = createContext<AlertsContextValue | null>(null);
const LOG_LIMIT = 300;

export const stateKey = (node: string, alertId: string) => `${node}:${alertId}`;

export function alertValueText(def: AlertDef, value: number): string {
  if (def.source.kind === "age") return `${Math.round(value)} s`;
  const f = FIELDS[def.source.metric];
  return `${formatValue(value, f)}${f.unit ? ` ${f.unit}` : ""}`;
}

const isOverrides = (v: unknown): v is Record<string, Override> =>
  isRecord(v) && Object.values(v).every((o) => isRecord(o) && typeof o.trigger === "number" && typeof o.release === "number");
const isStates = (v: unknown): v is Record<string, AlertState> =>
  isRecord(v) && Object.values(v).every((s) => isRecord(s) && typeof s.active === "boolean");
const isLog = (v: unknown): v is AlertLogEntry[] => Array.isArray(v) && v.every((e) => isRecord(e) && typeof e.at === "number");

/**
 * Evaluates every alert for every node once per second against the latest
 * reading (or its age), through the hysteresis state machine. Transitions go to
 * the log and a toast. State persists so a page reload does not re-fire.
 */
export function AlertsProvider({ children }: { children: React.ReactNode }) {
  const now = useNow();
  const { readings, skewS, nodes } = useStation();
  const [overrides, setOverrides] = useState<Record<string, Override>>({});
  const [noSeparation, setNoSeparationState] = useState(false);
  const [states, setStates] = useState<Record<string, AlertState>>({});
  const [log, setLog] = useState<AlertLogEntry[]>([]);
  const [toasts, setToasts] = useState<AlertLogEntry[]>([]);
  const statesRef = useRef<Record<string, AlertState>>({});
  const ready = useRef(false);

  useEffect(() => {
    setOverrides(load("uws:alert-overrides", {}, isOverrides));
    setNoSeparationState(load("uws:no-separation", false, isBool));
    statesRef.current = load("uws:alert-states", {}, isStates);
    setStates(statesRef.current);
    setLog(load("uws:alert-log", [], isLog));
    ready.current = true;
  }, []);

  const defs = useMemo(
    () =>
      ALERTS.map((d) => {
        const o = overrides[d.id];
        return o && !ruleProblem({ direction: d.direction, ...o }) ? { ...d, ...o } : d;
      }),
    [overrides],
  );

  useEffect(() => {
    if (!ready.current) return;
    const next = { ...statesRef.current };
    const fresh: AlertLogEntry[] = [];
    for (const node of nodes) {
      const r = readings[node.id];
      if (!r) continue;
      for (const def of defs) {
        const value = def.source.kind === "age" ? Math.max(0, now - skewS - r.ts) : r[def.source.metric];
        const key = stateKey(node.id, def.id);
        const step = stepAlert(next[key] ?? INITIAL_ALERT_STATE, value, effectiveRule(def, noSeparation), now);
        next[key] = step.state;
        if (step.transition) {
          fresh.push({
            id: `${key}:${now}:${step.transition.type}:${Math.random().toString(36).slice(2, 7)}`,
            at: now,
            node: node.id,
            alertId: def.id,
            type: step.transition.type,
            value: step.transition.value,
            noSeparation,
          });
        }
      }
    }
    if (fresh.length === 0) return;
    statesRef.current = next;
    setStates(next);
    save("uws:alert-states", next);
    setLog((prev) => {
      const merged = [...fresh.reverse(), ...prev].slice(0, LOG_LIMIT);
      save("uws:alert-log", merged);
      return merged;
    });
    setToasts((prev) => [...fresh.filter((e) => e.type === "fired"), ...prev].slice(0, 4));
  }, [now, readings, nodes, defs, noSeparation, skewS]);

  const setOverride = useCallback((id: string, o: Override | null) => {
    setOverrides((prev) => {
      const next = { ...prev };
      if (o) next[id] = o;
      else delete next[id];
      save("uws:alert-overrides", next);
      return next;
    });
  }, []);

  const setNoSeparation = useCallback((v: boolean) => {
    setNoSeparationState(v);
    save("uws:no-separation", v);
  }, []);

  const dismissToast = useCallback((id: string) => setToasts((t) => t.filter((x) => x.id !== id)), []);

  const clearLog = useCallback(() => {
    setLog([]);
    save("uws:alert-log", []);
  }, []);

  const value = useMemo(
    () => ({ defs, overrides, setOverride, noSeparation, setNoSeparation, states, log, clearLog }),
    [defs, overrides, setOverride, noSeparation, setNoSeparation, states, log, clearLog],
  );

  return (
    <AlertsContext.Provider value={value}>
      {children}
      <Toasts toasts={toasts} defs={defs} onDismiss={dismissToast} />
    </AlertsContext.Provider>
  );
}

function Toasts({ toasts, defs, onDismiss }: { toasts: AlertLogEntry[]; defs: AlertDef[]; onDismiss: (id: string) => void }) {
  useEffect(() => {
    if (toasts.length === 0) return;
    const oldest = toasts[toasts.length - 1];
    const id = window.setTimeout(() => oldest && onDismiss(oldest.id), 9000);
    return () => window.clearTimeout(id);
  }, [toasts, onDismiss]);

  return (
    <div aria-live="assertive" className="pointer-events-none fixed inset-x-3 bottom-3 z-50 flex flex-col items-end gap-2 sm:inset-x-auto sm:right-5 sm:bottom-5">
      {toasts.map((t) => {
        const def = defs.find((d) => d.id === t.alertId);
        if (!def) return null;
        const crit = def.severity === "critical";
        return (
          <div key={t.id} role="alert"
            className={`pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-2xl border bg-ink-850/95 p-4 shadow-2xl shadow-black/50 backdrop-blur ${crit ? "border-crit/50" : "border-warn/40"}`}>
            <BellRing aria-hidden className={`mt-0.5 size-4 shrink-0 ${crit ? "text-crit" : "text-warn"}`} />
            <div className="min-w-0 flex-1 text-sm">
              <p className="font-medium">{def.name} · {t.node}</p>
              <p className="text-fg-muted">
                {alertValueText(def, t.value)} reached the trigger of {alertValueText(def, def.trigger)}. Notifying {def.recipient}.
              </p>
              <Link href={def.route} className="mt-1.5 inline-block text-accent underline-offset-4 hover:underline">Open {def.routeLabel}</Link>
            </div>
            <button type="button" onClick={() => onDismiss(t.id)} className="rounded-md p-1 text-fg-subtle hover:text-fg" aria-label="Dismiss">
              <X className="size-4" aria-hidden />
            </button>
          </div>
        );
      })}
    </div>
  );
}

export function useAlerts(): AlertsContextValue {
  const ctx = useContext(AlertsContext);
  if (!ctx) throw new Error("useAlerts must be used inside <AlertsProvider>");
  return ctx;
}
