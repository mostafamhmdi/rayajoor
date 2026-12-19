import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        canvas: "#F8FAFC",
        surface: "#FFFFFF",
        line: "#E2E8F0",
        primary: {
          DEFAULT: "#2563EB",
          hover: "#1D4ED8",
          soft: "#EFF6FF",
          foreground: "#FFFFFF",
        },
        accent: {
          DEFAULT: "#06B6D4",
          soft: "#ECFEFF",
          emerald: "#10B981",
        },
        highlight: "#F97316",
        ink: {
          DEFAULT: "#0F172A",
          muted: "#475569",
          faint: "#64748B",
        },
      },
      fontFamily: {
        sans: ["var(--font-brand)", "system-ui", "sans-serif"],
      },
      boxShadow: {
        card: "0 24px 60px -28px rgba(37, 99, 235, 0.25)",
        lift: "0 18px 40px -15px rgba(37, 99, 235, 0.18)",
        soft: "0 12px 32px -18px rgba(15, 23, 42, 0.16)",
        glass: "0 8px 32px -24px rgba(15, 23, 42, 0.25)",
      },
      borderRadius: {
        "4xl": "2rem",
      },
      backgroundImage: {
        "cobalt-cyan":
          "linear-gradient(135deg, rgba(37, 99, 235, 0.12) 0%, rgba(6, 182, 212, 0.1) 55%, rgba(248, 250, 252, 0) 100%)",
      },
      transitionTimingFunction: {
        "out-expo": "cubic-bezier(0.16, 1, 0.3, 1)",
      },
    },
  },
  plugins: [],
};

export default config;
