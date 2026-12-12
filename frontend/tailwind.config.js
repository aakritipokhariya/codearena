/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
        mono: ["JetBrains Mono", "ui-monospace", "monospace"],
      },
      colors: {
        ink: { 950: "#0b0f17", 900: "#111723", 850: "#151c2b", 800: "#1b2333", 700: "#273044", 600: "#3a4560" },
        brand: { 400: "#fbbf24", 500: "#f59e0b", 600: "#d97706" },
      },
    },
  },
  plugins: [],
};
