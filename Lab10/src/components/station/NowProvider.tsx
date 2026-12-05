"use client";

import { createContext, useContext, useEffect, useState } from "react";

const NowContext = createContext<number>(0);

/** One shared 1-second clock (Unix seconds) so every age readout ticks together. */
export function NowProvider({ children }: { children: React.ReactNode }) {
  const [now, setNow] = useState(() => Math.floor(Date.now() / 1000));
  useEffect(() => {
    const id = window.setInterval(() => setNow(Math.floor(Date.now() / 1000)), 1000);
    return () => window.clearInterval(id);
  }, []);
  return <NowContext.Provider value={now}>{children}</NowContext.Provider>;
}

export function useNow(): number {
  return useContext(NowContext);
}
