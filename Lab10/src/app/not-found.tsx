import Link from "next/link";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center p-6 text-center">
      <div>
        <p className="num text-6xl font-light text-fg-subtle">404</p>
        <p className="mt-3 text-fg-muted">This page doesn&apos;t exist.</p>
        <Link href="/" className="mt-5 inline-block rounded-xl bg-accent px-4 py-2 font-medium text-accent-ink">Back to the dashboard</Link>
      </div>
    </main>
  );
}
