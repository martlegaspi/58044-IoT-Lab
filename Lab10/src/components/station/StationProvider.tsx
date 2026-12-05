"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { REFRESH_INTERVAL_MS } from "@/config";
import { useAuth } from "@/components/auth/AuthProvider";
import { apiGet, errorText } from "@/lib/client/api";
import { isRecord, load, save } from "@/lib/client/storage";
import { presetRange } from "@/lib/range";
import type { CurrentResponse, NodeInfo, NodesResponse, RangePreset, TelemetryRecord, TimeRange } from "@/lib/types";

export interface RangeSetting {
  preset: RangePreset;
  /** Only for custom ranges, Unix seconds. */
  from?: number;
  to?: number;
}

type Problem = { message: string; hint: string };

interface StationContextValue {
  meta: NodesResponse | null;
  metaError: Problem | null;
  retryMeta: () => void;
  nodes: NodeInfo[];
  node: NodeInfo | null;
  selectNode: (id: string) => void;
  rangeSetting: RangeSetting;
  setRangeSetting: (s: RangeSetting) => void;
  resolveRange: (now: number) => TimeRange;
  readings: Record<string, TelemetryRecord | null>;
  currentError: Problem | null;
  lastFetchAt: number | null;
  refreshCurrent: () => void;
  /** Demo only: node id → Unix time the simulated outage began. */
  offline: Record<string, number>;
  setOffline: (node: string, on: boolean) => void;
  offlineParam: string | undefined;
  /** Browser clock minus server clock, seconds. */
  skewS: number;
}

const StationContext = createContext<StationContextValue | null>(null);

const DEFAULT_RANGE: RangeSetting = { preset: "daily" };
const PRESETS: readonly RangePreset[] = ["daily", "weekly", "monthly", "custom"];

const isRangeMap = (v: unknown): v is Record<string, RangeSetting> =>
  isRecord(v) && Object.values(v).every((s) => isRecord(s) && PRESETS.includes(s.preset as RangePreset));
const isNumberMap = (v: unknown): v is Record<string, number> => isRecord(v) && Object.values(v).every((n) => typeof n === "number");

export function StationProvider({ children }: { children: React.ReactNode }) {
  const { getToken } = useAuth();
  const [meta, setMeta] = useState<NodesResponse | null>(null);
  const [metaError, setMetaError] = useState<Problem | null>(null);
  const [metaAttempt, setMetaAttempt] = useState(0);
  const [nodeId, setNodeId] = useState<string | null>(null);
  const [ranges, setRanges] = useState<Record<string, RangeSetting>>({});
  const [offline, setOfflineMap] = useState<Record<string, number>>({});
  const [readings, setReadings] = useState<Record<string, TelemetryRecord | null>>({});
  const [currentError, setCurrentError] = useState<Problem | null>(null);
  const [lastFetchAt, setLastFetchAt] = useState<number | null>(null);
  const [skewS, setSkewS] = useState(0);
  const [tick, setTick] = useState(0);
  const hydrated = useRef(false);

  // Restore per-browser preferences after mount (keeps SSR markup deterministic).
  useEffect(() => {
    setRanges(load("uws:ranges", {}, isRangeMap));
    setOfflineMap(load("uws:offline", {}, isNumberMap));
    setNodeId(load<string | null>("uws:node", null, (v): v is string | null => typeof v === "string"));
    hydrated.current = true;
  }, []);
  useEffect(() => {
    if (hydrated.current) save("uws:ranges", ranges);
  }, [ranges]);
  useEffect(() => {
    if (hydrated.current) save("uws:offline", offline);
  }, [offline]);

  useEffect(() => {
    const ctrl = new AbortController();
    apiGet<NodesResponse>("/api/nodes", {}, getToken, ctrl.signal)
      .then((m) => {
        setMeta(m);
        setMetaError(null);
        setSkewS(Math.floor(Date.now() / 1000) - m.serverTime);
      })
      .catch((err: unknown) => {
        if (!ctrl.signal.aborted) setMetaError(errorText(err));
      });
    return () => ctrl.abort();
  }, [getToken, metaAttempt]);

  const nodes = useMemo(() => meta?.nodes ?? [], [meta]);
  const node = nodes.find((n) => n.id === nodeId) ?? nodes[0] ?? null;
  const demo = meta?.settings.demo ?? false;

  const offlineParam = useMemo(() => {
    if (!demo) return undefined;
    const parts = Object.entries(offline).map(([id, since]) => `${id}:${since}`);
    return parts.length ? parts.join(",") : undefined;
  }, [demo, offline]);

  // Poll the current reading of every node.
  useEffect(() => {
    if (!meta) return;
    const ctrl = new AbortController();
    const run = () =>
      apiGet<CurrentResponse>("/api/current", { offline: offlineParam }, getToken, ctrl.signal)
        .then((r) => {
          setReadings(r.readings);
          setCurrentError(null);
          setLastFetchAt(Math.floor(Date.now() / 1000));
          setSkewS(Math.floor(Date.now() / 1000) - r.serverTime);
        })
        .catch((err: unknown) => {
          if (!ctrl.signal.aborted) setCurrentError(errorText(err));
        });
    void run();
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") void run();
    }, REFRESH_INTERVAL_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible") void run();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      ctrl.abort();
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [meta, offlineParam, getToken, tick]);

  const selectNode = useCallback((id: string) => {
    setNodeId(id);
    save("uws:node", id);
  }, []);

  const rangeSetting = (node && ranges[node.id]) || DEFAULT_RANGE;
  const setRangeSetting = useCallback(
    (s: RangeSetting) => {
      if (node) setRanges((prev) => ({ ...prev, [node.id]: s }));
    },
    [node],
  );

  const resolveRange = useCallback(
    (now: number): TimeRange => {
      if (rangeSetting.preset === "custom" && rangeSetting.from !== undefined && rangeSetting.to !== undefined) {
        return { preset: "custom", from: rangeSetting.from, to: Math.min(rangeSetting.to, now) };
      }
      return presetRange(rangeSetting.preset === "custom" ? "daily" : rangeSetting.preset, now);
    },
    [rangeSetting],
  );

  const setOffline = useCallback((id: string, on: boolean) => {
    setOfflineMap((prev) => {
      const next = { ...prev };
      if (on) next[id] = Math.floor(Date.now() / 1000);
      else delete next[id];
      return next;
    });
  }, []);

  const value: StationContextValue = {
    meta,
    metaError,
    retryMeta: () => setMetaAttempt((n) => n + 1),
    nodes,
    node,
    selectNode,
    rangeSetting,
    setRangeSetting,
    resolveRange,
    readings,
    currentError,
    lastFetchAt,
    refreshCurrent: () => setTick((n) => n + 1),
    offline: demo ? offline : {},
    setOffline,
    offlineParam,
    skewS,
  };
  return <StationContext.Provider value={value}>{children}</StationContext.Provider>;
}

export function useStation(): StationContextValue {
  const ctx = useContext(StationContext);
  if (!ctx) throw new Error("useStation must be used inside <StationProvider>");
  return ctx;
}
