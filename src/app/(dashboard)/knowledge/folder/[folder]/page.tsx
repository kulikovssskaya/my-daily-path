import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageShell } from "@/components/layout/PageShell";
import { BackLink } from "@/components/knowledge/BackLink";
import { folderTitle, getFolders } from "@/lib/knowledgeBase";

interface PageProps {
  params: Promise<{ folder: string }>;
}

export const dynamicParams = false;

export function generateStaticParams() {
  return getFolders().map((f) => ({ folder: f.id }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  return { title: folderTitle((await params).folder) };
}

export default async function KnowledgeFolderPage({ params }: PageProps) {
  const { folder: id } = await params;
  const folder = getFolders().find((f) => f.id === id);
  if (!folder) notFound();

  return (
    <PageShell title={folder.title} actions={<BackLink href="/knowledge">All folders</BackLink>}>
      <ul className="grid gap-3 sm:grid-cols-2">
        {folder.articles.map((a) => (
          <li key={a.slug}>
            <Link
              href={`/knowledge/${a.slug}`}
              // Articles are heavy: load one on click, not all 16 on sight.
              prefetch={false}
              className="block h-full rounded-2xl bg-card p-4 hover:bg-accent"
            >
              <h2 className="font-medium leading-snug">{a.title}</h2>
              <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{a.summary}</p>
            </Link>
          </li>
        ))}
      </ul>
    </PageShell>
  );
}
