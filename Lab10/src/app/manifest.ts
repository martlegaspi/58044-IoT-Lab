import type { MetadataRoute } from "next";
import { APP_INFO } from "@/config";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: APP_INFO.name,
    short_name: "Weather",
    description: "Class weather station dashboard: live readings, history, alerts and path checks.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#090b0a",
    theme_color: "#090b0a",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
      { src: "/icons/icon.svg", sizes: "any", type: "image/svg+xml" },
    ],
  };
}
