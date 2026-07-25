import type { ReactNode } from "react";

export function EmptyState({
  title,
  body,
  action,
  glyph = "¶",
}: {
  title: string;
  body: string;
  action?: ReactNode;
  glyph?: string;
}) {
  return (
    <div className="mx-auto flex max-w-sm flex-col items-center px-6 py-20 text-center">
      <span
        aria-hidden
        className="wordmark mb-5 grid size-14 place-items-center rounded-full border border-line bg-surface text-[26px] text-accent"
      >
        {glyph}
      </span>
      <h2 className="text-[19px] font-semibold tracking-[-0.015em]">{title}</h2>
      <p className="mt-1.5 text-[14.5px] leading-relaxed text-muted">{body}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}
