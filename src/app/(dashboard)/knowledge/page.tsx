import type { Metadata } from "next";
import Link from "next/link";
import { Folder } from "lucide-react";
import { PageShell } from "@/components/layout/PageShell";
import { getFolders } from "@/lib/knowledgeBase";

export const metadata: Metadata = { title: "Knowledge" };

export default function KnowledgeIndexPage() {
  return (
    <PageShell title="Knowledge">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {getFolders().map((f) => (
          <Link
            key={f.id}
            href={`/knowledge/folder/${f.id}`}
            className="flex flex-col gap-8 rounded-2xl bg-card p-5 hover:bg-accent"
          >
            <Folder className="size-7 fill-primary/20 text-primary" />
            <div>
              <h2 className="text-lg font-semibold tracking-tight">{f.title}</h2>
              <p className="text-sm text-muted-foreground">{f.articles.length} articles</p>
            </div>
          </Link>
        ))}
      </div>
    </PageShell>
  );
}
