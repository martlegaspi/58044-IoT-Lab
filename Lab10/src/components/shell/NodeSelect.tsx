"use client";

import { ChevronsUpDown } from "lucide-react";
import { useStation } from "@/components/station/StationProvider";
import { useReadingAge } from "@/hooks/useReadingAge";

export function NodeSelect() {
  const { nodes, node, selectNode } = useStation();
  const { stale, age } = useReadingAge(node?.id);
  if (!node) return null;
  return (
    <label className="relative flex min-w-0 items-center">
      <span className="sr-only">Sensor node</span>
      <span aria-hidden className={`pointer-events-none absolute left-3 size-2 rounded-full ${age === null ? "bg-fg-subtle" : stale ? "bg-alarm" : "bg-ok"}`} />
      <select value={node.id} onChange={(e) => selectNode(e.target.value)}
        className="h-9 w-full min-w-0 appearance-none truncate rounded-xl border border-line bg-ink-900 pr-8 pl-7 text-sm font-medium hover:border-line-strong sm:w-auto">
        {nodes.map((n) => (
          <option key={n.id} value={n.id}>
            {n.name} · {n.group}
          </option>
        ))}
      </select>
      <ChevronsUpDown aria-hidden className="pointer-events-none absolute right-2.5 size-3.5 text-fg-subtle" />
    </label>
  );
}
