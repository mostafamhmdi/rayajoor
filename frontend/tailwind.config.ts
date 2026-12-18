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
          foreground: "#FFFFFF",
        },
        accent: {
          DEFAULT: "#06B6D4",
          emerald: "#10B981",
        },
        highlight: "#F97316",
        ink: {
          DEFAULT: "#0F172A",
          muted: "#475569",
        },
      },
      fontFamily: {
        sans: [
          "var(--font-vazirmatn)",
          "Tahoma",
          "ui-sans-serif",
          "system-ui",
          "sans-serif",
        ],
      },
      boxShadow: {
        card: "0 24px 60px -28px rgba(37, 99, 235, 0.25)",
      },
    },
  },
  plugins: [],
};

export default config;
