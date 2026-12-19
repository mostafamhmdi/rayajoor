"use client";

import { useId, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, MessageCircleQuestion } from "lucide-react";

import type { FAQItem } from "../../lib/types";
import { cn, formatPersianNumber } from "../../lib/utils";

export interface FaqAccordionProps {
  items: FAQItem[];
  title?: string;
  subtitle?: string;
  className?: string;
  defaultOpenIndex?: number | null;
}

export function FaqAccordion({
  items,
  title = "پرسش‌های متداول",
  subtitle,
  className,
  defaultOpenIndex = 0,
}: FaqAccordionProps) {
  const baseId = useId();
  const [openIndex, setOpenIndex] = useState<number | null>(
    items.length > 0 ? defaultOpenIndex : null,
  );

  if (!items || items.length === 0) return null;

  return (
    <section
      dir="rtl"
      aria-label={title}
      className={cn("scroll-mt-28", className)}
    >
      <div className="mb-4 flex flex-col gap-1.5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200/70 bg-blue-50 px-2.5 py-1 text-[10px] font-extrabold text-blue-700">
            <MessageCircleQuestion className="h-3.5 w-3.5" />
            پاسخ سریع به سوال‌های رایج
          </span>
          <h2 className="mt-2.5 text-[19px] font-black leading-9 tracking-tight text-slate-950 sm:text-[21px]">
            {title}
          </h2>
          {subtitle ? (
            <p className="mt-1.5 text-[12px] leading-7 text-slate-500">{subtitle}</p>
          ) : null}
        </div>
        <span className="inline-flex w-fit items-center rounded-full border border-slate-200/80 bg-white px-2.5 py-1 text-[10.5px] font-bold text-slate-500 tabular-nums">
          {formatPersianNumber(items.length)} پرسش
        </span>
      </div>

      <div className="space-y-2.5">
        {items.map((item, index) => {
          const open = openIndex === index;
          const buttonId = `${baseId}-faq-trigger-${index}`;
          const panelId = `${baseId}-faq-panel-${index}`;

          return (
            <article
              key={`${item.question}-${index}`}
              className={cn(
                "overflow-hidden rounded-2xl border bg-white transition-colors duration-200",
                open
                  ? "border-blue-300/70 shadow-[0_18px_42px_-34px_rgba(37,99,235,0.55)]"
                  : "border-slate-200/80 hover:border-slate-300/90",
              )}
            >
              <h3>
                <button
                  type="button"
                  id={buttonId}
                  aria-expanded={open}
                  aria-controls={panelId}
                  onClick={() => setOpenIndex(open ? null : index)}
                  className="flex w-full items-center justify-between gap-3 px-4 py-4 text-right focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 focus-visible:ring-offset-2 sm:px-5"
                >
                  <span className="flex min-w-0 items-start gap-3">
                    <span
                      className={cn(
                        "mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-xl border text-[11px] font-black tabular-nums transition-colors",
                        open
                          ? "border-blue-600 bg-blue-600 text-white"
                          : "border-slate-200/80 bg-slate-50 text-slate-500",
                      )}
                    >
                      {formatPersianNumber(index + 1)}
                    </span>
                    <span
                      className={cn(
                        "text-[13px] font-extrabold leading-7 transition-colors sm:text-[13.5px]",
                        open ? "text-slate-950" : "text-slate-800",
                      )}
                    >
                      {item.question}
                    </span>
                  </span>
                  <span
                    aria-hidden="true"
                    className={cn(
                      "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border transition-all duration-200",
                      open
                        ? "rotate-180 border-blue-200/80 bg-blue-50 text-blue-700"
                        : "border-slate-200/80 bg-slate-50 text-slate-400",
                    )}
                  >
                    <ChevronDown className="h-4 w-4" />
                  </span>
                </button>
              </h3>

              <AnimatePresence initial={false}>
                {open ? (
                  <motion.div
                    key="faq-content"
                    id={panelId}
                    role="region"
                    aria-labelledby={buttonId}
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                    className="overflow-hidden"
                  >
                    <div className="border-t border-slate-100 px-4 pb-4 pt-3.5 sm:px-5 sm:pb-5">
                      <p className="text-[12.5px] leading-8 text-slate-600">
                        {item.answer}
                      </p>
                    </div>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </article>
          );
        })}
      </div>
    </section>
  );
}
