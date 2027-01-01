import type { Metadata } from "next";
import dynamic from "next/dynamic";
import { PageShell } from "@/components/layout/PageShell";

const EnglishWorkspace = dynamic(
  () =>
    import("@/components/english/EnglishWorkspace").then((m) => ({
      default: m.EnglishWorkspace,
    })),
  {
    loading: () => (
      <div className="text-sm text-muted-foreground">Loading…</div>
    ),
  }
);

export const metadata: Metadata = { title: "Daily English" };

export default function EnglishPage() {
  return (
    <PageShell title="Daily English">
      <EnglishWorkspace />
    </PageShell>
  );
}
