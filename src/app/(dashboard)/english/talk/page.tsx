import type { Metadata } from "next";
import { BackLink } from "@/components/layout/BackLink";
import { PageShell } from "@/components/layout/PageShell";
import { EnglishLesson } from "@/components/english/EnglishLesson";

export const metadata: Metadata = { title: "Talk" };

export default function EnglishTalkPage() {
  return (
    <PageShell title="Talk" actions={<BackLink href="/english">Daily English</BackLink>}>
      <EnglishLesson type="talk" />
    </PageShell>
  );
}
