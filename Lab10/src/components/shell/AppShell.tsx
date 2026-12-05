"use client";

import { useStation } from "@/components/station/StationProvider";
import { StateMessage } from "@/components/ui/StateMessage";
import { useReadingAge } from "@/hooks/useReadingAge";
import { BottomNav, Header } from "@/components/shell/Header";
import { StaleBanner } from "@/components/shell/StaleBanner";

/** Page chrome shared by every view: header, stale banner, bottom nav on phones. */
export function AppShell({ children }: { children: React.ReactNode }) {
  const { meta, metaError, retryMeta, node } = useStation();
  const { stale } = useReadingAge(node?.id);

  if (metaError) {
    return (
      <main className="grid min-h-dvh place-items-center p-6">
        <StateMessage kind="error" title={metaError.message} hint={metaError.hint}
          action={<button type="button" onClick={retryMeta} className="mt-2 rounded-xl border border-line-strong px-4 py-2 text-sm hover:bg-ink-800">Try again</button>} />
      </main>
    );
  }
  if (!meta) {
    return (
      <main className="grid min-h-dvh place-items-center p-6">
        <StateMessage kind="loading" title="Connecting to the stations…" />
      </main>
    );
  }
  if (meta.nodes.length === 0) {
    return (
      <main className="grid min-h-dvh place-items-center p-6">
        <StateMessage kind="empty" title="No nodes are configured." hint="Add your node ids to NODE_IDS (comma-separated) and redeploy." />
      </main>
    );
  }

  return (
    <div data-stale={stale ? "true" : "false"} className="tokens-animate min-h-dvh pb-24 md:pb-10">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-accent focus:px-3 focus:py-2 focus:text-accent-ink">
        Skip to content
      </a>
      <Header />
      <StaleBanner />
      <main id="main" className="mx-auto w-full max-w-[1440px] px-4 pt-5 sm:px-6">
        {children}
      </main>
      <BottomNav />
    </div>
  );
}
