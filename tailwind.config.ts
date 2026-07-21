import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: "#0B2545",   // donkerblauw - primaire kleur
          50: "#EEF2F8",
          100: "#D6E0EE",
          200: "#AEC1DD",
          300: "#85A2CC",
          400: "#4C74A8",
          500: "#1F4B85",
          600: "#163A6B",
          700: "#0B2545",
          800: "#081A33",
          900: "#040D1A",
        },
        accent: {
          DEFAULT: "#2E7DE1",   // subtiel blauw
          light: "#EAF2FD",
        },
        success: {
          DEFAULT: "#16A34A",
          light: "#DCFCE7",
        },
        warning: {
          DEFAULT: "#DC2626",
          light: "#FEE2E2",
        },
        surface: {
          DEFAULT: "#FFFFFF",
          subtle: "#F7F9FC",
          dark: "#0F1B2D",
          darkSubtle: "#152238",
        },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
      },
      borderRadius: {
        xl: "0.875rem",
        "2xl": "1.25rem",
      },
      boxShadow: {
        card: "0 1px 3px rgba(11,37,69,0.08), 0 1px 2px rgba(11,37,69,0.06)",
        "card-hover": "0 4px 12px rgba(11,37,69,0.12)",
      },
    },
  },
  plugins: [],
};

export default config;
