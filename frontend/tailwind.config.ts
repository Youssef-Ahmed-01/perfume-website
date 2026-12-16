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
        offer: "#8A3B2E",
        danger: "#7A2E22",
        dangerbg: "#F6E3DE",
        bundle: "#5C4470",
        gold: "#C9A86A",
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
