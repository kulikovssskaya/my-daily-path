import "server-only";

import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";

/**
 * Knowledge base loader.
 *
 * Content lives as Markdown files (with YAML frontmatter) under the repo-root
 * `knowledge-base/` folder. Drop a new `.md` file with frontmatter and it shows
 * up automatically in the site — no code changes needed.
 */

const KB_DIR = path.join(process.cwd(), "knowledge-base");

export interface KbArticleMeta {
  slug: string;
  /** First-level directory, see FOLDER_TITLES. */
  folder: string;
  title: string;
  section: string;
  summary: string;
  tags: string[];
  source?: string;
  imported?: string;
  updated?: string;
  status: string;
}

export interface KbArticle extends KbArticleMeta {
  body: string;
}

/**
 * Folders = first-level directories of `knowledge-base/`. To add one, create a directory
 * with `.md` files; list it here only to give it a nicer title.
 */
const FOLDER_TITLES: Record<string, string> = {
  "ml-analytics": "ML и аналитика",
};

export interface KbFolder {
  id: string;
  title: string;
  articles: KbArticleMeta[];
}

function walk(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walk(full));
    } else if (
      entry.isFile() &&
      entry.name.toLowerCase().endsWith(".md") &&
      entry.name.toLowerCase() !== "readme.md"
    ) {
      out.push(full);
    }
  }
  return out;
}

function toStringArray(value: unknown): string[] {
  if (Array.isArray(value)) return value.map(String);
  if (typeof value === "string" && value.trim()) return [value];
  return [];
}

/** First meaningful paragraph of the body, used as a card summary. */
function deriveSummary(content: string): string {
  const lines = content.split("\n");
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    if (line.startsWith("#")) continue; // heading
    if (line.startsWith(">")) continue; // blockquote / callout
    if (line.startsWith("|")) continue; // table
    if (line.startsWith("---")) continue; // divider
    if (line.startsWith("```")) continue; // code fence
    return line.replace(/[*_`>#]/g, "").slice(0, 200);
  }
  return "";
}

function parse(file: string): KbArticle {
  const raw = fs.readFileSync(file, "utf8");
  const { data, content } = matter(raw);
  const slug = path.basename(file, ".md");
  const [folder, ...rest] = path.relative(KB_DIR, file).split(path.sep);
  return {
    slug,
    folder: rest.length > 0 ? folder : "other",
    title: typeof data.title === "string" ? data.title : slug,
    section: typeof data.section === "string" ? data.section : "Прочее",
    summary: typeof data.summary === "string" ? data.summary : deriveSummary(content),
    tags: toStringArray(data.tags),
    source: typeof data.source === "string" ? data.source : undefined,
    imported: typeof data.imported === "string" ? data.imported : undefined,
    updated: typeof data.updated === "string" ? data.updated : undefined,
    status: typeof data.status === "string" ? data.status : "ready",
    body: content,
  };
}

export function getAllArticles(): KbArticleMeta[] {
  return walk(KB_DIR)
    .map(parse)
    .map((article) => {
      const { body: _body, ...meta } = article;
      void _body;
      return meta;
    })
    .sort((a, b) => a.section.localeCompare(b.section, "ru"));
}

export function getArticle(slug: string): KbArticle | null {
  const file = walk(KB_DIR).find((f) => path.basename(f, ".md") === slug);
  return file ? parse(file) : null;
}

export function folderTitle(id: string): string {
  return FOLDER_TITLES[id] ?? id.charAt(0).toUpperCase() + id.slice(1).replaceAll("-", " ");
}

export function getFolders(): KbFolder[] {
  const byId = new Map<string, KbArticleMeta[]>();
  for (const article of getAllArticles()) {
    byId.set(article.folder, [...(byId.get(article.folder) ?? []), article]);
  }
  return [...byId]
    .map(([id, articles]) => ({ id, title: folderTitle(id), articles }))
    .sort((a, b) => a.title.localeCompare(b.title, "ru"));
}
