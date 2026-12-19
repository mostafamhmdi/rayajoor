import type { ReactNode } from "react";

import { cn } from "../../lib/utils";

export interface MarkdownContentProps {
  content?: string | null;
  className?: string;
}

type MarkdownBlock =
  | { type: "heading"; level: 2 | 3; text: string; id: string }
  | { type: "paragraph"; text: string }
  | { type: "list"; ordered: boolean; items: string[] };

export interface MarkdownHeading {
  id: string;
  level: 2 | 3;
  text: string;
  plainText: string;
}

function stripInlineFormatting(text: string): string {
  return text
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .trim();
}

function slugifyHeading(text: string): string {
  const slug = stripInlineFormatting(text)
    .toLowerCase()
    .replace(/[^a-z0-9\u0600-\u06FF\u200c]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || "section";
}

function parseBlocks(markdown: string): MarkdownBlock[] {
  const lines = markdown.replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n");
  const blocks: MarkdownBlock[] = [];
  let paragraphLines: string[] = [];
  let list: { ordered: boolean; items: string[] } | null = null;
  let headingIndex = 0;

  const flushParagraph = () => {
    if (paragraphLines.length > 0) {
      blocks.push({ type: "paragraph", text: paragraphLines.join(" ").trim() });
      paragraphLines = [];
    }
  };

  const flushList = () => {
    if (list && list.items.length > 0) {
      blocks.push({ type: "list", ordered: list.ordered, items: list.items });
    }
    list = null;
  };

  for (const rawLine of lines) {
    const line = rawLine.trimEnd();
    const trimmed = line.trim();

    if (!trimmed) {
      flushParagraph();
      flushList();
      continue;
    }

    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      flushParagraph();
      flushList();
      blocks.push({ type: "paragraph", text: "---" });
      continue;
    }

    const headingMatch = /^(#{1,4})\s+(.+?)\s*#*$/.exec(trimmed);
    if (headingMatch) {
      flushParagraph();
      flushList();
      const level: 2 | 3 = headingMatch[1].length <= 2 ? 2 : 3;
      const text = headingMatch[2].trim();
      const id = `section-${headingIndex}-${slugifyHeading(text)}`;
      headingIndex += 1;
      blocks.push({ type: "heading", level, text, id });
      continue;
    }

    const bulletMatch = /^[-*•]\s+(.+)$/.exec(trimmed);
    if (bulletMatch) {
      flushParagraph();
      if (!list || list.ordered) {
        flushList();
        list = { ordered: false, items: [] };
      }
      list.items.push(bulletMatch[1].trim());
      continue;
    }

    const orderedMatch = /^\d+[.)]\s+(.+)$/.exec(trimmed);
    if (orderedMatch) {
      flushParagraph();
      if (!list || !list.ordered) {
        flushList();
        list = { ordered: true, items: [] };
      }
      list.items.push(orderedMatch[1].trim());
      continue;
    }

    flushList();
    paragraphLines.push(trimmed);
  }

  flushParagraph();
  flushList();
  return blocks;
}

function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const pattern = /(\*\*[^*]+\*\*|`[^`]+`)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let index = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    const key = `${keyPrefix}-inline-${index++}`;
    if (token.startsWith("**") && token.endsWith("**")) {
      nodes.push(
        <strong key={key} className="font-extrabold text-slate-900">
          {token.slice(2, -2)}
        </strong>,
      );
    } else {
      nodes.push(
        <code
          key={key}
          dir="ltr"
          className="mx-0.5 inline-block rounded-md border border-slate-200/80 bg-slate-100 px-1.5 py-0.5 align-middle font-mono text-[0.86em] font-semibold text-slate-800"
        >
          {token.slice(1, -1)}
        </code>,
      );
    }
    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }
  return nodes;
}

/**
 * Extracts deterministic heading anchors from markdown content. The returned
 * `id` values match the `id` attributes rendered by `<MarkdownContent />`.
 */
export function extractMarkdownHeadings(content?: string | null): MarkdownHeading[] {
  const source = (content ?? "").trim();
  if (!source) return [];
  return parseBlocks(source)
    .filter(
      (block): block is Extract<MarkdownBlock, { type: "heading" }> =>
        block.type === "heading",
    )
    .map((block) => ({
      id: block.id,
      level: block.level,
      text: block.text,
      plainText: stripInlineFormatting(block.text),
    }));
}

export function MarkdownContent({ content, className }: MarkdownContentProps) {
  const source = (content ?? "").trim();
  if (!source) return null;

  const blocks = parseBlocks(source);

  return (
    <div dir="rtl" className={cn("text-right", className)}>
      {blocks.map((block, blockIndex) => {
        const key = `md-block-${blockIndex}`;

        if (block.type === "heading") {
          if (block.level === 2) {
            return (
              <h2
                key={key}
                id={block.id}
                className="mb-3.5 mt-8 scroll-mt-28 text-[19px] font-black leading-9 tracking-tight text-slate-950 first:mt-0 sm:text-[21px]"
              >
                {renderInline(block.text, key)}
              </h2>
            );
          }
          return (
            <h3
              key={key}
              id={block.id}
              className="mb-2.5 mt-6 scroll-mt-28 text-[15.5px] font-extrabold leading-8 text-slate-900 first:mt-0"
            >
              {renderInline(block.text, key)}
            </h3>
          );
        }

        if (block.type === "list") {
          const ListTag = block.ordered ? "ol" : "ul";
          return (
            <ListTag
              key={key}
              className={cn(
                "my-4 space-y-2.5 pr-6 text-[13px] leading-8 text-slate-600 marker:font-bold marker:text-blue-600",
                block.ordered ? "list-decimal" : "list-disc",
              )}
            >
              {block.items.map((item, itemIndex) => (
                <li key={`${key}-item-${itemIndex}`} className="pr-1">
                  {renderInline(item, `${key}-${itemIndex}`)}
                </li>
              ))}
            </ListTag>
          );
        }

        if (block.text === "---") {
          return <hr key={key} className="my-7 border-slate-200/80" />;
        }

        return (
          <p key={key} className="my-4 text-[13px] leading-8 text-slate-600 first:mt-0 sm:text-[13.5px]">
            {renderInline(block.text, key)}
          </p>
        );
      })}
    </div>
  );
}
