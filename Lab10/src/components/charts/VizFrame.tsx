import { StateMessage } from "@/components/ui/StateMessage";

interface Props {
  loading: boolean;
  empty: boolean;
  emptyHint?: string;
  height?: string;
  children: React.ReactNode;
}

/** Fixed-height frame that shows a skeleton while loading and a plain-language empty state. */
export function VizFrame({ loading, empty, emptyHint = "Try a longer range, or check Path check if the node should have published.", height = "h-72 sm:h-80", children }: Props) {
  if (loading && empty) {
    return (
      <div className={`${height} relative overflow-hidden rounded-xl bg-ink-850`} aria-busy="true">
        <div className="absolute inset-0 animate-pulse bg-gradient-to-r from-transparent via-ink-800 to-transparent" />
        <span className="sr-only">Loading chart…</span>
      </div>
    );
  }
  if (empty) {
    return (
      <div className={`${height} grid place-items-center rounded-xl border border-dashed border-line`}>
        <StateMessage kind="empty" title="No data for this range." hint={emptyHint} compact />
      </div>
    );
  }
  return <div className={`${height} relative ${loading ? "opacity-70 transition-opacity" : ""}`}>{children}</div>;
}
