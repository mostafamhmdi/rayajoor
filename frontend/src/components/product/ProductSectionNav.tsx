"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";

import { cn } from "../../lib/utils";

export interface ProductSectionNavItem {
  id: string;
  label: string;
}

export interface ProductSectionNavProps {
  sections: ProductSectionNavItem[];
  className?: string;
}

const SCROLL_OFFSET = 152;

export function ProductSectionNav({ sections, className }: ProductSectionNavProps) {
  const [activeId, setActiveId] = useState(sections[0]?.id ?? "");

  useEffect(() => {
    if (sections.length === 0) return;

    const updateActive = () => {
      let current = sections[0].id;
      for (const section of sections) {
        const element = document.getElementById(section.id);
        if (!element) continue;
        const top = element.getBoundingClientRect().top;
        if (top - SCROLL_OFFSET <= 12) {
          current = section.id;
        }
      }
      setActiveId(current);
    };

    updateActive();
    window.addEventListener("scroll", updateActive, { passive: true });
    window.addEventListener("resize", updateActive);
    return () => {
      window.removeEventListener("scroll", updateActive);
      window.removeEventListener("resize", updateActive);
    };
  }, [sections]);

  const handleSelect = (id: string) => {
    const element = document.getElementById(id);
    if (!element) return;
    const top = element.getBoundingClientRect().top + window.scrollY - SCROLL_OFFSET + 16;
    window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
    setActiveId(id);
    try {
      window.history.replaceState(null, "", `#${id}`);
    } catch {
      // Ignore history restrictions in embedded contexts.
    }
  };

  if (sections.length === 0) return null;

  return (
    <div className={cn("sticky top-[60px] z-30 sm:top-[68px]", className)}>
      <nav
        aria-label="بخش‌های صفحه محصول"
        className="no-scrollbar flex items-center gap-1 overflow-x-auto rounded-2xl border border-slate-200/80 bg-white/90 p-1.5 shadow-[0_18px_40px_-32px_rgba(15,23,42,0.45)] backdrop-blur-xl"
      >
        {sections.map((section) => {
          const active = activeId === section.id;
          return (
            <button
              key={section.id}
              type="button"
              onClick={() => handleSelect(section.id)}
              aria-current={active ? "true" : undefined}
              className={cn(
                "relative shrink-0 rounded-xl px-4 py-2.5 text-[12px] font-extrabold transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 sm:px-5 sm:text-[12.5px]",
                active ? "text-white" : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-950",
              )}
            >
              {active ? (
                <motion.span
                  layoutId="productSectionActiveTab"
                  aria-hidden="true"
                  className="absolute inset-0 rounded-xl bg-[linear-gradient(135deg,#0F172A_0%,#1E293B_100%)] shadow-[0_10px_22px_-12px_rgba(15,23,42,0.8)]"
                  transition={{ type: "spring", stiffness: 420, damping: 34 }}
                />
              ) : null}
              <span className="relative z-10">{section.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
