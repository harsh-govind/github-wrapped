import Link from "next/link";
import type { PagerProps } from "@/types";

export function Pager({ page, pages, href, label }: PagerProps) {
  if (pages < 2) return null;
  const near = [1, page - 1, page, page + 1, pages].filter(
    (p) => p >= 1 && p <= pages,
  );
  const shown = [...new Set(near)].sort((a, b) => a - b);
  return (
    <nav className="pager" aria-label={label}>
      {page > 1 ? (
        <Link href={href(page - 1)} scroll={false}>
          Previous
        </Link>
      ) : (
        <span>Previous</span>
      )}
      <ol>
        {shown.map((p, i) => (
          <li key={p}>
            {i > 0 && p - shown[i - 1] > 1 && <span aria-hidden="true">…</span>}
            <Link
              href={href(p)}
              scroll={false}
              aria-current={p === page ? "page" : undefined}
            >
              {p}
            </Link>
          </li>
        ))}
      </ol>
      {page < pages ? (
        <Link href={href(page + 1)} scroll={false}>
          Next
        </Link>
      ) : (
        <span>Next</span>
      )}
    </nav>
  );
}
