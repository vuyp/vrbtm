import type { ReactNode } from "react";

/**
 * The one empty state in the product. It says what is missing and, where the
 * viewer can do something about it, gives them the control to do it — no
 * decorative glyph standing in for an illustration.
 */
export function EmptyState({
  title,
  body,
  action,
  icon,
}: {
  title: string;
  body: string;
  action?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="mx-auto flex max-w-sm flex-col items-center px-6 py-16 text-center">
      {icon ? (
        <span
          aria-hidden
          className="mb-4 grid size-11 place-items-center rounded-full bg-surface-2 text-muted"
        >
          {icon}
        </span>
      ) : null}
      <h2 className="text-lede font-semibold tracking-[-0.014em]">{title}</h2>
      <p className="mt-1.5 text-ui leading-relaxed text-muted">{body}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}
