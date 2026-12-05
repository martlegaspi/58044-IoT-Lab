"use client";

import { useRef } from "react";
import { LogOut, Settings2, X } from "lucide-react";
import { APP_INFO, LOCK_VISUALIZATION, MISSED_CYCLES_FOR_STALE, STANDARD_VISUALIZATIONS } from "@/config";
import { useAuth } from "@/components/auth/AuthProvider";
import { useStation } from "@/components/station/StationProvider";
import { Switch } from "@/components/ui/Switch";

export function SettingsDialog() {
  const ref = useRef<HTMLDialogElement>(null);
  const { meta, node, offline, setOffline } = useStation();
  const { enabled: authEnabled, email, signOut } = useAuth();
  if (!meta || !node) return null;
  const { publishIntervalS, staleAfterS, demo } = meta.settings;

  return (
    <>
      <button type="button" onClick={() => ref.current?.showModal()} aria-label="Settings and about"
        className="inline-flex size-9 items-center justify-center rounded-xl border border-line bg-ink-900 text-fg-muted transition-colors hover:border-line-strong hover:text-fg">
        <Settings2 className="size-4" aria-hidden />
      </button>
      <dialog ref={ref} aria-labelledby="settings-title"
        onClick={(e) => e.target === ref.current && ref.current.close()}
        className="m-auto w-[min(32rem,calc(100vw-1.5rem))] rounded-[var(--radius-card)] border border-line-strong bg-ink-900 p-0 text-fg shadow-2xl shadow-black/60">
        <div className="flex items-center justify-between border-b border-line px-6 py-4">
          <h2 id="settings-title" className="text-lg font-semibold tracking-tight">Settings</h2>
          <button type="button" onClick={() => ref.current?.close()} aria-label="Close" className="rounded-lg p-1.5 text-fg-subtle hover:text-fg">
            <X className="size-4" aria-hidden />
          </button>
        </div>

        <div className="max-h-[75dvh] space-y-7 overflow-y-auto px-6 py-5">
          <section>
            <Switch
              tone="warn"
              label={`Simulate ${node.name} offline`}
              checked={offline[node.id] !== undefined}
              disabled={!demo}
              onChange={(on) => setOffline(node.id, on)}
              description={
                demo
                  ? "Freezes this node's demo feed at the current minute so you can watch the reading age past the stale limit, the Node offline alert fire once, and Path check localise the fault."
                  : "Only available in Demo mode. With a real node, unplug its antenna or power instead."
              }
            />
          </section>

          <section className="space-y-2 text-sm">
            <h3 className="font-medium">Stale data</h3>
            <p className="text-fg-muted">
              A reading is stale after <strong className="num text-fg">{staleAfterS} s</strong>. The node publishes every{" "}
              <span className="num text-fg">{publishIntervalS} s</span>, so the default of {MISSED_CYCLES_FOR_STALE} missed cycles
              ({MISSED_CYCLES_FOR_STALE * publishIntervalS} s) tolerates one or two lost LoRa packets without crying wolf, but still flags a node that has
              actually stopped within a few minutes. Change it with <code className="num text-fg">STALE_AFTER_S</code>.
            </p>
          </section>

          <section className="space-y-2 text-sm">
            <h3 className="font-medium">Visualizations</h3>
            <p className="text-fg-muted">
              {LOCK_VISUALIZATION
                ? `Locked to the standard set (${STANDARD_VISUALIZATIONS.join(", ")}). Every group sees the same charts.`
                : "Unlocked: each group's own plug-ins appear in the chart switcher next to the built-ins."}{" "}
              Toggle <code className="num text-fg">LOCK_VISUALIZATION</code> in <code className="num text-fg">src/config.ts</code>.
            </p>
          </section>

          {authEnabled && (
            <section className="flex items-center justify-between gap-4 text-sm">
              <div>
                <h3 className="font-medium">Account</h3>
                <p className="text-fg-muted">{email}</p>
              </div>
              <button type="button" onClick={() => void signOut()} className="inline-flex h-9 items-center gap-2 rounded-lg border border-line-strong px-3 hover:bg-ink-800">
                <LogOut className="size-4" aria-hidden /> Sign out
              </button>
            </section>
          )}

          <section className="space-y-1 border-t border-line pt-5 text-sm text-fg-muted">
            <h3 className="font-medium text-fg">About</h3>
            <p>{APP_INFO.name} v{APP_INFO.version} — {APP_INFO.course}.</p>
            <p>
              {node.name} · {node.group} · {node.location} · id <span className="num">{node.id}</span>
            </p>
            <p>Data source: {demo ? "Demo (generated on the server, nothing here was measured)." : "Firebase Realtime Database (read on the server)."}</p>
          </section>
        </div>
      </dialog>
    </>
  );
}
