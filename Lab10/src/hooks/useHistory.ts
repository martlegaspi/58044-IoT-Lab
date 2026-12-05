"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { useStation } from "@/components/station/StationProvider";
import { apiGet, errorText } from "@/lib/client/api";
import type { HistoryResponse } from "@/lib/types";

interface HistoryState {
  data: HistoryResponse | null;
  loading: boolean;
  error: { message: string; hint: string } | null;
  reload: () => void;
}

/**
 * Bounded history query for the selected node and its own range.
 * Rolling presets re-query once per publish interval so the chart keeps up.
 */
export function useHistory(): HistoryState {
  const { node, rangeSetting, resolveRange, offlineParam, meta } = useStation();
  const { getToken } = useAuth();
  const [data, setData] = useState<HistoryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<HistoryState["error"]>(null);
  const [attempt, setAttempt] = useState(0);
  const keyRef = useRef("");

  const nodeId = node?.id;
  const rangeKey = `${rangeSetting.preset}:${rangeSetting.from ?? ""}:${rangeSetting.to ?? ""}`;
  const intervalS = meta?.settings.publishIntervalS ?? 60;

  useEffect(() => {
    if (!nodeId) return;
    const ctrl = new AbortController();
    const key = `${nodeId}|${rangeKey}|${offlineParam ?? ""}`;
    const run = (background: boolean) => {
      const r = resolveRange(Math.floor(Date.now() / 1000));
      if (!background) setLoading(true);
      apiGet<HistoryResponse>("/api/history", { node: nodeId, from: r.from, to: r.to, offline: offlineParam }, getToken, ctrl.signal)
        .then((res) => {
          setData(res);
          setError(null);
        })
        .catch((err: unknown) => {
          if (!ctrl.signal.aborted) setError(errorText(err));
        })
        .finally(() => {
          if (!ctrl.signal.aborted) setLoading(false);
        });
    };
    // Clear the previous node/range immediately so stale points never show under a new label.
    if (keyRef.current !== key) setData(null);
    keyRef.current = key;
    run(false);
    const id = rangeSetting.preset === "custom" ? undefined : window.setInterval(() => run(true), intervalS * 1000);
    return () => {
      ctrl.abort();
      if (id) window.clearInterval(id);
    };
    // resolveRange is derived from rangeKey; listing it would refetch on every render.
  }, [nodeId, rangeKey, offlineParam, getToken, intervalS, attempt]);

  const reload = useCallback(() => setAttempt((n) => n + 1), []);
  return { data, loading, error, reload };
}
