/**
 * Server-compatible Schema.org JSON-LD renderer.
 * Escapes `<` to prevent script-tag breakout / XSS from CMS content.
 */

export type JsonLdData = Record<string, unknown> | Array<Record<string, unknown>>;

export interface JsonLdProps {
  data: JsonLdData;
  id?: string;
}

export function JsonLd({ data, id }: JsonLdProps) {
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  return (
    <script
      id={id}
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: json }}
    />
  );
}
