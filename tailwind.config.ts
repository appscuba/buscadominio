import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          navy: "#0a1628",
          navyLight: "#12263f",
          navyLighter: "#1b3557",
          green: "#22c55e",
          greenDark: "#15803d",
          gold: "#f59e0b",
        },
      },
    },
  },
  plugins: [],
};

export default config;
