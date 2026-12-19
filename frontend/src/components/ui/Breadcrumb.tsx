import Link from "next/link";
import { ChevronLeft } from "lucide-react";

import { cn } from "../../lib/utils";

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export interface BreadcrumbProps {
  items: BreadcrumbItem[];
  className?: string;
}

export function Breadcrumb({ items, className }: BreadcrumbProps) {
  return (
    <nav
      aria-label="مسیر صفحه"
      className={cn(
        "flex flex-wrap items-center gap-1 text-[11.5px] font-medium text-slate-500",
        className,
      )}
    >
      {items.map((item, index) => {
        const isLast = index === items.length - 1;
        return (
          <span
            key={`${item.label}-${index}`}
            className="inline-flex min-w-0 items-center gap-1"
          >
            {item.href && !isLast ? (
              <Link
                href={item.href}
                className="rounded-md px-1.5 py-0.5 transition-colors hover:text-blue-700"
              >
                {item.label}
              </Link>
            ) : (
              <span
                aria-current={isLast ? "page" : undefined}
                className={cn(
                  "max-w-[220px] truncate px-1.5 py-0.5 sm:max-w-xs md:max-w-md",
                  isLast && "font-bold text-slate-800",
                )}
              >
                {item.label}
              </span>
            )}
            {!isLast ? (
              <ChevronLeft aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-slate-300" />
            ) : null}
          </span>
        );
      })}
    </nav>
  );
}
