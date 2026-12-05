import { AlertsProvider } from "@/components/alerts/AlertsProvider";
import { AuthGate } from "@/components/auth/AuthGate";
import { AppShell } from "@/components/shell/AppShell";
import { NowProvider } from "@/components/station/NowProvider";
import { StationProvider } from "@/components/station/StationProvider";

export default function StationLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGate>
      <NowProvider>
        <StationProvider>
          <AlertsProvider>
            <AppShell>{children}</AppShell>
          </AlertsProvider>
        </StationProvider>
      </NowProvider>
    </AuthGate>
  );
}
