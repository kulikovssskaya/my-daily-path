import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { PageShell } from "@/components/layout/PageShell";
import { KnowledgeMarkdown } from "@/components/knowledge/KnowledgeMarkdown";
import { BackLink } from "@/components/knowledge/BackLink";
import { folderTitle, getAllArticles, getArticle } from "@/lib/knowledgeBase";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return getAllArticles().map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const article = getArticle(slug);
  return { title: article ? article.title : "Knowledge Base" };
}

export default async function KnowledgeArticlePage({ params }: PageProps) {
  const { slug } = await params;
  const article = getArticle(slug);

  if (!article) notFound();

  const url = article.source?.match(/^https?:\/\/\S+/)?.[0];
  // The title is already in the page header.
  const body = article.body.replace(/^\s*# .*\n/, "");

  return (
    <PageShell
      title={article.title}
      actions={
        <BackLink href={`/knowledge/folder/${article.folder}`}>{folderTitle(article.folder)}</BackLink>
      }
    >
      <article className="max-w-3xl">
        <KnowledgeMarkdown>{body}</KnowledgeMarkdown>
        {url ? (
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-8 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
          >
            Source <ExternalLink className="size-3.5" />
          </a>
        ) : article.source ? (
          <p className="mt-8 text-sm text-muted-foreground">{article.source}</p>
        ) : null}
      </article>
    </PageShell>
  );
}
