import { CircleAlert, Inbox, LoaderCircle } from "lucide-react";

interface Props {
  kind: "loading" | "empty" | "error";
  title: string;
  hint?: string;
  action?: React.ReactNode;
  compact?: boolean;
}

const ICON = { loading: LoaderCircle, empty: Inbox, error: CircleAlert } as const;

/** One consistent way to say "loading", "nothing here" or "this broke — here's the fix". */
export function StateMessage({ kind, title, hint, action, compact = false }: Props) {
  const Icon = ICON[kind];
  return (
    <div role={kind === "error" ? "alert" : "status"} aria-live="polite"
      className={`flex flex-col items-center justify-center text-center ${compact ? "gap-1.5 py-6" : "gap-2.5 py-12"}`}>
      <Icon aria-hidden className={`size-5 ${kind === "loading" ? "animate-spin text-fg-subtle" : kind === "error" ? "text-crit" : "text-fg-subtle"}`} />
      <p className={`font-medium ${kind === "error" ? "text-fg" : "text-fg-muted"}`}>{title}</p>
      {hint && <p className="max-w-sm text-sm text-fg-subtle">{hint}</p>}
      {action}
    </div>
  );
}
