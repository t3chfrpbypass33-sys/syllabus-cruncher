"use client";

import katex from "katex";

type Props = { text: string };

export function MathText({ text }: Props) {
  if (!text) return null;

  // Normaliser les antislashs doubles
  const normalized = text.replace(/\\\\([()[\]])/g, "\\$1");

  // Détection des formules : $$...$$, \[...\], \(...\), $...$
  const mathRegex =
    /(\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\]|\\\([\s\S]+?\\\)|\$[^$\n]+?\$)/g;

  const parts = normalized.split(mathRegex);

  return (
    <>
      {parts.map((part, index) => {
        if (!part) return null;

        const isDisplay =
          (part.startsWith("$$") && part.endsWith("$$")) ||
          (part.startsWith("\\[") && part.endsWith("\\]"));

        const isInline =
          (part.startsWith("\\(") && part.endsWith("\\)")) ||
          (part.startsWith("$") && part.endsWith("$"));

        if (isDisplay || isInline) {
          const delimLen = isDisplay
            ? part.startsWith("$$") ? 2 : 2
            : part.startsWith("\\(") ? 2 : 1;

          const tex = part.slice(delimLen, -delimLen).trim();

          const html = katex.renderToString(tex, {
            displayMode: isDisplay,
            throwOnError: false,
            trust: false,
            strict: "ignore",
          });

          return (
            <span
              key={index}
              className={
                isDisplay
                  ? "block my-2 max-w-full overflow-x-auto text-center"
                  : "inline-block mx-0.5"
              }
              dangerouslySetInnerHTML={{ __html: html }}
            />
          );
        }

        // Rendu Markdown pour le texte ordinaire (gras, italique, code)
        let html = part
          .replace(/&/g, "&amp;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;");

        // **gras**
        html = html.replace(/\*\*(.+?)\*\*/g, '<strong class="font-bold text-on-surface">$1</strong>');
        // *italique*
        html = html.replace(/(?<!\*)\*([^*]+?)\*(?!\*)/g, '<em class="italic">$1</em>');
        // `code`
        html = html.replace(/`([^`]+)`/g, '<code class="rounded bg-surface-container px-1 py-0.5 font-mono text-xs">$1</code>');

        return (
          <span
            key={index}
            dangerouslySetInnerHTML={{ __html: html }}
          />
        );
      })}
    </>
  );
}
