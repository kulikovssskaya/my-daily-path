import type { Metadata } from "next";
import { BackLink } from "@/components/layout/BackLink";
import { PageShell } from "@/components/layout/PageShell";
import { EnglishLesson } from "@/components/english/EnglishLesson";

export const metadata: Metadata = { title: "Video" };

export default function EnglishVideoPage() {
  return (
    <PageShell title="Video" actions={<BackLink href="/english">Daily English</BackLink>}>
      <EnglishLesson type="video" />
    </PageShell>
  );
}
