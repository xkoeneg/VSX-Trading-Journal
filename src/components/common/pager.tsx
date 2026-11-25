import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { pageCount } from "@/lib/paginate";

/**
 * Page-by-page navigation for a long list: "Showing 13–24 of 52" + prev / next arrows.
 * `page` is 1-based. Renders nothing when everything fits on one page.
 */
export function Pager({
  page,
  pageSize,
  total,
  onPageChange,
}: {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
}) {
  if (total <= pageSize) return null;
  const pages = pageCount(total, pageSize);
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);

  return (
    <nav
      aria-label="Pagination"
      className="mt-4 flex items-center justify-center gap-3 border-t pt-4 sm:justify-between"
    >
      <p className="hidden text-xs text-muted-foreground sm:block">
        Showing{" "}
        <span className="num text-foreground">
          {from}–{to}
        </span>{" "}
        of <span className="num text-foreground">{total}</span>
      </p>
      <div className="flex items-center gap-3">
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label="Previous page"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeft className="size-4" />
        </Button>
        <p className="text-xs text-muted-foreground">
          Page <span className="num text-foreground">{page}</span> of{" "}
          <span className="num text-foreground">{pages}</span>
        </p>
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label="Next page"
          disabled={page >= pages}
          onClick={() => onPageChange(page + 1)}
        >
          <ChevronRight className="size-4" />
        </Button>
      </div>
    </nav>
  );
}
