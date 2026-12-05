import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans } from "next/font/google";
import { APP_INFO } from "@/config";
import { AuthProvider } from "@/components/auth/AuthProvider";
import "./globals.css";

const sans = IBM_Plex_Sans({ subsets: ["latin"], weight: ["300", "400", "500", "600"], variable: "--font-plex-sans", display: "swap" });
const mono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-plex-mono", display: "swap" });

export const metadata: Metadata = {
  title: { default: APP_INFO.name, template: `%s · ${APP_INFO.name}` },
  description: "Live and historical readings, alerts and path checks for the class weather stations.",
  applicationName: APP_INFO.name,
  appleWebApp: { capable: true, title: "Weather", statusBarStyle: "black-translucent" },
  icons: { icon: "/icons/icon.svg", apple: "/icons/icon-192.png" },
};

export const viewport: Viewport = {
  themeColor: "#090b0a",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  // Read on the server; only these booleans/public ids reach the browser.
  const authEnabled = process.env.AUTH_ENABLED?.trim().toLowerCase() === "true";
  const firebase = {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY ?? "",
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ?? "",
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? "",
  };
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`}>
      <body>
        <AuthProvider enabled={authEnabled} firebase={firebase}>
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
