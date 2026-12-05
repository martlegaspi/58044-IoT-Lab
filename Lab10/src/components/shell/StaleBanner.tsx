"use client";

import Link from "next/link";
import { TriangleAlert } from "lucide-react";
import { useStation } from "@/components/station/StationProvider";
import { useReadingAge } from "@/hooks/useReadingAge";
import { formatAge } from "@/lib/format";

export function StaleBanner() {
  const { node, readings, currentError, meta } = useStation();
  const { age, stale, staleAfterS } = useReadingAge(node?.id);
  if (!node) return null;

  if (currentError) {
    return (
      <div role="alert" className="border-b border-crit/30 bg-crit/10">
        <p className="mx-auto max-w-[1440px] px-4 py-2.5 text-sm sm:px-6">
          <strong className="font-medium text-alarm">Can&apos;t refresh readings.</strong>{" "}
          <span className="text-fg-muted">{currentError.message} {currentError.hint}</span>
        </p>
      </div>
    );
  }
  if (!stale) return null;
  const interval = meta?.settings.publishIntervalS ?? 60;
  return (
    <div role="alert" className="border-b border-alarm/30 bg-alarm/10">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2.5 text-sm sm:px-6">
        <TriangleAlert className="size-4 text-alarm" aria-hidden />
        <p>
          <strong className="font-medium text-alarm">Stale data.</strong>{" "}
          {readings[node.id]
            ? <>The last reading from {node.name} arrived <span className="num text-alarm">{formatAge(age ?? 0)}</span>; nothing new for more than {staleAfterS} s ({Math.round(staleAfterS / interval)} publish cycles). Values shown are not current.</>
            : <>{node.name} has never published a current reading.</>}
        </p>
        <Link href="/path-check" className="font-medium text-fg underline underline-offset-4 hover:text-accent">Find the failing stage</Link>
      </div>
    </div>
  );
}
