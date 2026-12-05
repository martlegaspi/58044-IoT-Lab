"use client";

import { LIVE_METRICS } from "@/config";
import { HeroReading } from "@/components/live/HeroReading";
import { LinkCard } from "@/components/live/LinkCard";
import { MetricCard } from "@/components/live/MetricCard";
import { useStation } from "@/components/station/StationProvider";
import { StateMessage } from "@/components/ui/StateMessage";

/** Part B: every current value with its unit, PM2.5 largest, suspect channels distinct, refreshed every 10 s. */
export function LiveSection() {
  const { node, readings, meta } = useStation();
  if (!node) return null;
  const reading = readings[node.id];

  return (
    <section aria-labelledby="live-title" className="grid gap-3 lg:grid-cols-12">
      <h2 id="live-title" className="sr-only">Live readings for {node.name}</h2>
      <div className="lg:col-span-5">
        <HeroReading reading={reading} nodeId={node.id} demo={meta?.source === "demo"} />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:col-span-7">
        {reading === null ? (
          <div className="col-span-full rounded-2xl border border-dashed border-line">
            <StateMessage kind="empty" title={`${node.name} has no current reading.`}
              hint={`Nothing exists at devices/${node.id}/current yet. Check that the node id matches NODE_IDS, then run Path check.`} />
          </div>
        ) : (
          <>
            {LIVE_METRICS.map((m) => <MetricCard key={m} metric={m} reading={reading} />)}
            <LinkCard reading={reading} />
          </>
        )}
      </div>
    </section>
  );
}
