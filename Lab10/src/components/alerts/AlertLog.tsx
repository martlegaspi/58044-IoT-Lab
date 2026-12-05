"use client";

import { Download, Trash2 } from "lucide-react";
import { alertValueText, useAlerts } from "@/components/alerts/AlertsProvider";
import { Panel } from "@/components/ui/Panel";
import { StateMessage } from "@/components/ui/StateMessage";
import { downloadBlob } from "@/lib/client/api";
import { toCsv } from "@/lib/csv";
import { formatDateTime, isoLocal } from "@/lib/format";

/** Every fire and release, newest first, kept in this browser. */
export function AlertLog() {
  const { log, defs, clearLog } = useAlerts();

  function exportCsv() {
    const rows = log.map((e) => {
      const d = defs.find((x) => x.id === e.alertId);
      return [isoLocal(e.at), e.node, d?.name ?? e.alertId, e.type, d ? alertValueText(d, e.value) : e.value, d?.severity ?? "", d?.recipient ?? "", e.noSeparation ? "release = trigger" : "separated"];
    });
    downloadBlob(new Blob([toCsv([["time", "node", "alert", "event", "value", "severity", "recipient", "mode"], ...rows])], { type: "text/csv" }), "alert-log.csv");
  }

  return (
    <Panel title="Alert log" subtitle="Each alert fires once per excursion. Released events show when it cleared."
      actions={log.length > 0 && (
        <div className="flex gap-1.5">
          <button type="button" onClick={exportCsv} className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line px-2.5 text-sm text-fg-muted hover:text-fg">
            <Download className="size-3.5" aria-hidden /> CSV
          </button>
          <button type="button" onClick={clearLog} className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line px-2.5 text-sm text-fg-muted hover:text-fg">
            <Trash2 className="size-3.5" aria-hidden /> Clear
          </button>
        </div>
      )}>
      {log.length === 0 ? (
        <StateMessage kind="empty" title="No alerts yet." hint="When a reading crosses a trigger, the event appears here with its time and recipient." compact />
      ) : (
        <div className="-mx-5 overflow-x-auto">
          <table className="w-full min-w-[40rem] text-left text-sm">
            <thead className="text-fg-subtle">
              <tr className="border-b border-line">
                <th scope="col" className="px-5 py-2 font-normal">Time</th>
                <th scope="col" className="px-2 py-2 font-normal">Alert</th>
                <th scope="col" className="px-2 py-2 font-normal">Event</th>
                <th scope="col" className="px-2 py-2 font-normal">Value</th>
                <th scope="col" className="px-2 py-2 font-normal">Recipient</th>
                <th scope="col" className="px-5 py-2 font-normal">Mode</th>
              </tr>
            </thead>
            <tbody>
              {log.slice(0, 100).map((e) => {
                const d = defs.find((x) => x.id === e.alertId);
                return (
                  <tr key={e.id} className="border-b border-line/60 last:border-0">
                    <td className="num px-5 py-2 whitespace-nowrap text-fg-muted">{formatDateTime(e.at)}</td>
                    <td className="px-2 py-2">{d?.name ?? e.alertId} <span className="text-fg-subtle">· {e.node}</span></td>
                    <td className={`px-2 py-2 ${e.type === "fired" ? (d?.severity === "critical" ? "text-crit" : "text-warn") : "text-ok"}`}>{e.type === "fired" ? "Fired" : "Released"}</td>
                    <td className="num px-2 py-2 whitespace-nowrap">{d ? alertValueText(d, e.value) : e.value}</td>
                    <td className="px-2 py-2 text-fg-muted">{e.type === "fired" ? d?.recipient : "—"}</td>
                    <td className={`px-5 py-2 ${e.noSeparation ? "text-warn" : "text-fg-subtle"}`}>{e.noSeparation ? "release = trigger" : "separated"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
}
