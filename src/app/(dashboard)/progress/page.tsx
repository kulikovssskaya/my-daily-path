import type { Metadata } from "next";
import dynamic from "next/dynamic";
import { PageShell } from "@/components/layout/PageShell";
import { BackupMenu } from "@/components/progress/BackupMenu";

const ProgressWorkspace = dynamic(
  () =>
    import("@/components/progress/ProgressWorkspace").then((m) => ({
      default: m.ProgressWorkspace,
    })),
  { loading: () => <div className="text-sm text-muted-foreground">Loading…</div> }
);

export const metadata: Metadata = { title: "Progress" };

export default function ProgressPage() {
  return (
    <PageShell title="Progress" actions={<BackupMenu />}>
      <ProgressWorkspace />
    </PageShell>
  );
}
