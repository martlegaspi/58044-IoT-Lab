import type { Status } from "@/lib/types";

export const STATUS_TEXT_CLASS: Record<Status, string> = {
  ok: "text-ok",
  warn: "text-warn",
  critical: "text-crit",
  unknown: "text-fg-subtle",
};

const DOT: Record<Status, string> = {
  ok: "bg-ok",
  warn: "bg-warn",
  critical: "bg-crit",
  unknown: "bg-fg-subtle",
};

/** Status is always colour + shape + text, never colour alone. */
export function StatusDot({ status, className = "" }: { status: Status; className?: string }) {
  const shape = status === "critical" ? "rotate-45 rounded-[2px]" : status === "warn" ? "rounded-[2px]" : "rounded-full";
  return <span aria-hidden className={`inline-block size-2 shrink-0 ${shape} ${DOT[status]} ${className}`} />;
}
