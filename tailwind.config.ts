import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: {
          DEFAULT: "#0B0E14",
          900: "#0B0E14",
          800: "#12161F",
          700: "#1A1F2B",
          600: "#242B3A",
        },
        paper: "#F5F3EE",
        marigold: {
          DEFAULT: "#F2B705",
          400: "#F5C635",
          500: "#F2B705",
          600: "#D89F03",
        },
        crimson: "#C4302B",
        emerald: "#2BA88F",
      },
      fontFamily: {
        display: ["var(--font-display)", "sans-serif"],
        body: ["var(--font-body)", "sans-serif"],
        mono: ["var(--font-mono)", "monospace"],
      },
      backgroundImage: {
        spotlight:
          "radial-gradient(60% 50% at 50% 0%, rgba(242,183,5,0.16) 0%, rgba(11,14,20,0) 70%)",
      },
      borderRadius: {
        stub: "0.5rem",
      },
    },
  },
  plugins: [],
};

export default config;
