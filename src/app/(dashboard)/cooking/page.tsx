import type { Metadata } from "next";
import { PageShell } from "@/components/layout/PageShell";
import { CookingWorkspace } from "@/components/cooking/CookingWorkspace";

export const metadata: Metadata = { title: "Cooking" };

export default function CookingPage() {
  return (
    <PageShell title="Cooking">
      <CookingWorkspace />
    </PageShell>
  );
}
