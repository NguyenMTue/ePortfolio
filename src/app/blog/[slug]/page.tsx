import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { PublicHeader } from "@/components/portfolio/PublicHeader";
import { getPublicPostBySlug, isSafePublicHref } from "@/lib/portfolio-data";

export const dynamic = "force-dynamic";

function renderInlineMarkdown(text: string): ReactNode[] {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("`") && part.endsWith("`") && part.length >= 2) {
      return (
        <code
          key={idx}
          className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[0.9em] text-slate-900"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith("**") && part.endsWith("**") && part.length >= 4) {
      return (
        <strong key={idx} className="font-semibold text-slate-900">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

function renderSafeMarkdownBlocks(content: string): ReactNode[] {
  const lines = content.split(/\r?\n/);
  const blocks: ReactNode[] = [];
  let i = 0;
  let blockIndex = 0;

  while (i < lines.length) {
    const line = lines[i] ?? "";
    const trimmed = line.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    if (trimmed.startsWith("```")) {
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !(lines[i] ?? "").trim().startsWith("```")) {
        codeLines.push(lines[i] ?? "");
        i += 1;
      }
      if (i < lines.length) {
        i += 1;
      }
      blocks.push(
        <pre
          key={`code-${blockIndex++}`}
          className="overflow-x-auto rounded-xl bg-slate-900 p-4 font-mono text-xs leading-relaxed text-slate-100"
        >
          <code>{codeLines.join("\n")}</code>
        </pre>,
      );
      continue;
    }

    if (trimmed.startsWith("### ")) {
      blocks.push(
        <h3
          key={`h3-${blockIndex++}`}
          className="pt-2 text-base font-bold text-slate-900"
        >
          {renderInlineMarkdown(trimmed.slice(4))}
        </h3>,
      );
      i += 1;
      continue;
    }

    if (trimmed.startsWith("## ")) {
      blocks.push(
        <h2
          key={`h2-${blockIndex++}`}
          className="pt-3 text-lg font-bold text-slate-900"
        >
          {renderInlineMarkdown(trimmed.slice(3))}
        </h2>,
      );
      i += 1;
      continue;
    }

    if (trimmed.startsWith("# ")) {
      blocks.push(
        <h2
          key={`h1-${blockIndex++}`}
          className="pt-3 text-xl font-bold text-slate-900"
        >
          {renderInlineMarkdown(trimmed.slice(2))}
        </h2>,
      );
      i += 1;
      continue;
    }

    if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
      const listItems: string[] = [];
      while (i < lines.length) {
        const cur = (lines[i] ?? "").trim();
        if (cur.startsWith("- ") || cur.startsWith("* ")) {
          listItems.push(cur.slice(2));
          i += 1;
        } else {
          break;
        }
      }
      blocks.push(
        <ul
          key={`ul-${blockIndex++}`}
          className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-slate-700"
        >
          {listItems.map((item, idx) => (
            <li key={idx}>{renderInlineMarkdown(item)}</li>
          ))}
        </ul>,
      );
      continue;
    }

    const paragraphLines: string[] = [];
    while (i < lines.length) {
      const cur = (lines[i] ?? "").trim();
      if (
        !cur ||
        cur.startsWith("```") ||
        cur.startsWith("# ") ||
        cur.startsWith("## ") ||
        cur.startsWith("### ") ||
        cur.startsWith("- ") ||
        cur.startsWith("* ")
      ) {
        break;
      }
      paragraphLines.push(cur);
      i += 1;
    }

    blocks.push(
      <p
        key={`p-${blockIndex++}`}
        className="text-sm leading-relaxed text-slate-700 sm:text-base"
      >
        {renderInlineMarkdown(paragraphLines.join(" "))}
      </p>,
    );
  }

  return blocks;
}

function formatDateVi(iso: string | null | undefined): string {
  if (!iso) {
    return "Chưa gắn ngày xuất bản";
  }
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso.slice(0, 10);
  }
  return date.toLocaleDateString("vi-VN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { dbState, post } = await getPublicPostBySlug(slug);

  if (dbState === "connected" && !post) {
    notFound();
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <PublicHeader />

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto flex max-w-4xl flex-col gap-6 overflow-x-hidden px-4 py-8 focus:outline-none sm:px-6"
      >
        <div>
          <Link
            href="/#m7"
            className="inline-flex items-center rounded-md text-xs font-semibold text-blue-700 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
          >
            ← Quay lại Dashboard công khai (M7)
          </Link>
        </div>

        {dbState !== "connected" || !post ? (
          <section className="rounded-2xl border border-amber-200 bg-amber-50 p-6">
            <h1 className="text-lg font-bold text-amber-950">
              Chưa thể tải bài viết lúc này
            </h1>
            <p className="mt-2 text-sm text-amber-900">
              Hệ thống chưa kết nối cơ sở dữ liệu PostgreSQL (<code>DATABASE_URL</code>
              ). Vui lòng quay lại sau hoặc kiểm tra trạng thái tại{" "}
              <Link href="/api/health" className="font-semibold underline">
                /api/health
              </Link>
              .
            </p>
          </section>
        ) : (
          <article className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
            <header className="space-y-3 border-b border-slate-100 pb-5">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span className="rounded bg-slate-900 px-2 py-0.5 text-[11px] font-bold text-white">
                  M7 · Blog kỹ thuật
                </span>
                <span>
                  Ngày xuất bản: {formatDateVi(post.publishedAt ?? post.createdAt)}
                </span>
              </div>

              <h1 className="text-2xl font-bold leading-snug text-slate-900 sm:text-3xl">
                {post.title}
              </h1>

              {post.excerpt && (
                <p className="text-sm leading-relaxed text-slate-600 sm:text-base">
                  {post.excerpt}
                </p>
              )}

              {post.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {post.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-slate-700"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              )}
            </header>

            {isSafePublicHref(post.coverUrl) && (
              <div className="overflow-hidden rounded-xl border border-slate-200">
                <Image
                  src={post.coverUrl}
                  alt={`Ảnh bìa bài viết ${post.title}`}
                  width={1200}
                  height={630}
                  unoptimized
                  className="h-auto w-full object-cover"
                />
              </div>
            )}

            <div className="space-y-4">
              {renderSafeMarkdownBlocks(post.contentMd)}
            </div>
          </article>
        )}
      </main>
    </div>
  );
}
