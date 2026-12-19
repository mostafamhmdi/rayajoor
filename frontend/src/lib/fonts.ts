/**
 * Single source of truth for typography.
 *
 * Every component and CSS rule points at the `--font-brand` variable, so the
 * whole storefront can switch typeface by editing ONLY this file.
 */

import { Vazirmatn } from "next/font/google";

export const brandFont = Vazirmatn({
  subsets: ["arabic", "latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
  variable: "--font-brand",
  display: "swap",
});

/*
 * ---------------------------------------------------------------------------
 * 30-second drop-in swap to local IRANSansX or YekanBakh (.woff2)
 * ---------------------------------------------------------------------------
 * 1) Put your licensed .woff2 files in `frontend/public/fonts/`.
 * 2) Comment out the Google `Vazirmatn` declaration above and the matching
 *    import, then uncomment the block below (adjust file names/weights).
 * 3) That's it — no component, Tailwind config or CSS edit is required.
 *
 * import localFont from "next/font/local";
 *
 * export const brandFont = localFont({
 *   src: [
 *     { path: "../../public/fonts/IRANSansX-Light.woff2", weight: "300", style: "normal" },
 *     { path: "../../public/fonts/IRANSansX-Regular.woff2", weight: "400", style: "normal" },
 *     { path: "../../public/fonts/IRANSansX-Medium.woff2", weight: "500", style: "normal" },
 *     { path: "../../public/fonts/IRANSansX-DemiBold.woff2", weight: "600", style: "normal" },
 *     { path: "../../public/fonts/IRANSansX-Bold.woff2", weight: "700", style: "normal" },
 *     { path: "../../public/fonts/IRANSansX-ExtraBold.woff2", weight: "800", style: "normal" },
 *   ],
 *   variable: "--font-brand",
 *   display: "swap",
 *   fallback: ["system-ui", "sans-serif"],
 * });
 */
