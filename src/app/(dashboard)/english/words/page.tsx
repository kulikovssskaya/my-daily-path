import type { Metadata } from "next";
import { BackLink } from "@/components/layout/BackLink";
import { PageShell } from "@/components/layout/PageShell";
import { EnglishLesson } from "@/components/english/EnglishLesson";

export const metadata: Metadata = { title: "Words" };

export default function EnglishWordsPage() {
  return (
    <PageShell title="Words" actions={<BackLink href="/english">Daily English</BackLink>}>
      <EnglishLesson type="words" />
    </PageShell>
  );
}
