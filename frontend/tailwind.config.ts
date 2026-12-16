import type { Config } from "tailwindcss";
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ivory: "#F3EEDF",
        charcoal: "#252722",
        sand: "#B9A98B",
        earth: "#765C43",
        stone: "#E5DFD1",
      },
      fontFamily: {
        serif: ["var(--font-serif)", "Georgia", "Times New Roman", "serif"],
        sans: ["system-ui", "-apple-system", "Segoe UI", "var(--font-arabic)", "sans-serif"],
      },
    },
  },
  plugins: [],
};
export default config;
