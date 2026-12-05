import type { Metadata } from "next";
import { PathCheckView } from "@/components/pathcheck/PathCheckView";

export const metadata: Metadata = { title: "Path check" };

export default function PathCheckPage() {
  return <PathCheckView />;
}
