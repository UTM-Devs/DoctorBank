import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "var(--surface)",
        foreground: "var(--on-surface)",
        surface: {
          DEFAULT: "var(--surface)",
          container: "var(--surface-container)",
          high: "var(--surface-container-high)",
          variant: "var(--surface-variant)",
        },
        outline: "var(--outline)",
        brand: {
          primary: "var(--gemini-blue)",
          accent: "var(--gemini-accent)",
          muted: "var(--on-surface-muted)",
        },
      },
      fontFamily: {
        sans: ["var(--font-sans)", "Inter", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "monospace"],
      },
    },
  },
  plugins: [],
};

export default config;
