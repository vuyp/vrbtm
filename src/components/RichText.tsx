"use client";

import Link from "next/link";
import { tokenize } from "@/lib/text";
import { prettyUrl } from "@/lib/format";

/**
 * Renders a post body with live hashtags, mentions and links. Nothing here is
 * dangerouslySetInnerHTML — tokens become React nodes, so user text can never
 * become markup.
 */
export function RichText({
  body,
  className = "",
}: {
  body: string;
  className?: string;
}) {
  const linkClass =
    "text-accent decoration-accent-line underline-offset-2 hover:underline";

  return (
    <p className={`prose-post ${className}`}>
      {tokenize(body).map((token, i) => {
        switch (token.kind) {
          case "tag":
            return (
              <Link
                key={i}
                href={`/tag/${encodeURIComponent(token.value)}`}
                className={linkClass}
                onClick={(e) => e.stopPropagation()}
              >
                {token.raw}
              </Link>
            );
          case "mention":
            return (
              <Link
                key={i}
                href={`/${token.value}`}
                className={linkClass}
                onClick={(e) => e.stopPropagation()}
              >
                {token.raw}
              </Link>
            );
          case "link":
            return (
              <a
                key={i}
                href={token.value}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className={linkClass}
                onClick={(e) => e.stopPropagation()}
              >
                {prettyUrl(token.value)}
              </a>
            );
          default:
            return <span key={i}>{token.value}</span>;
        }
      })}
    </p>
  );
}
