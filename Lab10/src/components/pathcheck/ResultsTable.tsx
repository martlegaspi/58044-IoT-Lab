"use client";

import { useEffect, useState } from "react";
import { Download, Plus, Trash2, Wand2 } from "lucide-react";
import { Panel } from "@/components/ui/Panel";
import { downloadBlob } from "@/lib/client/api";
import { isRecord, load, save } from "@/lib/client/storage";
import { toCsv } from "@/lib/csv";
import type { StageResult } from "@/lib/pathcheck";

interface Row {
  id: string;
  item: string;
  question: string;
  expected: string;
  observed: string;
  conclusion: string;
}

const COLUMNS: ReadonlyArray<{ key: keyof Omit<Row, "id">; label: string; width: string }> = [
  { key: "item", label: "Item / Stage", width: "w-32" },
  { key: "question", label: "Question or check", width: "w-64" },
  { key: "expected", label: "Expected", width: "w-56" },
  { key: "observed", label: "Observed", width: "w-56" },
  { key: "conclusion", label: "Conclusion", width: "w-48" },
];

const isRows = (v: unknown): v is Row[] => Array.isArray(v) && v.every((r) => isRecord(r) && typeof r.id === "string" && typeof r.item === "string");

function seed(stages: readonly StageResult[]): Row[] {
  return stages.map((s) => ({ id: s.id, item: s.name, question: s.check, expected: s.expected, observed: "", conclusion: "" }));
}

/** The lab's recorded-results table, editable, kept per node in this browser, exportable to CSV. */
export function ResultsTable({ nodeId, stages }: { nodeId: string; stages: readonly StageResult[] }) {
  const key = `uws:path-results:${nodeId}`;
  const [rows, setRows] = useState<Row[]>([]);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);

  useEffect(() => {
    setRows(load(key, seed(stages), isRows));
    setLoadedKey(key);
    // Seeded once per node on purpose: later stage updates must not overwrite what the student typed.
  }, [key]);

  useEffect(() => {
    if (loadedKey === key) save(key, rows);
  }, [rows, key, loadedKey]);

  const update = (id: string, field: keyof Omit<Row, "id">, value: string) =>
    setRows((rs) => rs.map((r) => (r.id === id ? { ...r, [field]: value } : r)));

  function fillObserved() {
    setRows((rs) =>
      rs.map((r) => {
        const s = stages.find((x) => x.id === r.id);
        return s && !r.observed ? { ...r, observed: `[app] ${s.evidence.join(" ") || "no evidence"}` } : r;
      }),
    );
  }

  function exportCsv() {
    downloadBlob(
      new Blob([toCsv([COLUMNS.map((c) => c.label), ...rows.map((r) => COLUMNS.map((c) => r[c.key]))])], { type: "text/csv" }),
      `path-check_${nodeId}.csv`,
    );
  }

  return (
    <Panel title="Recorded results" subtitle="Write what you observed with each independent check, then your conclusion. Saved in this browser."
      actions={
        <div className="flex flex-wrap gap-1.5">
          <button type="button" onClick={fillObserved} className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line px-2.5 text-sm text-fg-muted hover:text-fg">
            <Wand2 className="size-3.5" aria-hidden /> Prefill from app
          </button>
          <button type="button" onClick={exportCsv} className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line px-2.5 text-sm text-fg-muted hover:text-fg">
            <Download className="size-3.5" aria-hidden /> CSV
          </button>
        </div>
      }>
      <div className="-mx-5 overflow-x-auto">
        <table className="w-full min-w-[60rem] text-left text-sm">
          <thead className="text-fg-subtle">
            <tr className="border-b border-line">
              {COLUMNS.map((c) => <th key={c.key} scope="col" className={`px-2 py-2 font-normal first:pl-5 ${c.width}`}>{c.label}</th>)}
              <th scope="col" className="w-10 pr-5"><span className="sr-only">Remove</span></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-b border-line/60 align-top last:border-0">
                {COLUMNS.map((c) => (
                  <td key={c.key} className="px-1 py-1.5 first:pl-4">
                    <textarea aria-label={`${c.label} for ${r.item || "row"}`} value={r[c.key]} rows={2}
                      onChange={(e) => update(r.id, c.key, e.target.value)}
                      className={`min-h-[3.25rem] w-full resize-y rounded-lg [field-sizing:content] border border-transparent bg-transparent px-2 py-1.5 leading-snug hover:border-line focus:border-accent focus:bg-ink-850 ${c.key === "item" ? "font-medium" : "text-fg-muted"}`} />
                  </td>
                ))}
                <td className="py-2 pr-4">
                  <button type="button" onClick={() => setRows((rs) => rs.filter((x) => x.id !== r.id))} aria-label={`Remove row ${r.item}`}
                    className="rounded-md p-1.5 text-fg-subtle hover:text-crit">
                    <Trash2 className="size-3.5" aria-hidden />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" onClick={() => setRows((rs) => [...rs, { id: crypto.randomUUID(), item: "", question: "", expected: "", observed: "", conclusion: "" }])}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line px-2.5 text-sm text-fg-muted hover:text-fg">
          <Plus className="size-3.5" aria-hidden /> Add row
        </button>
        <button type="button" onClick={() => setRows(seed(stages))} className="h-8 rounded-lg px-2.5 text-sm text-fg-subtle hover:text-fg">Reset table</button>
      </div>
    </Panel>
  );
}
