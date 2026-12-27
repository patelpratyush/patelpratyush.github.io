/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./components/**/*.{js,jsx}", "./app/**/*.{js,jsx}", "./data/**/*.js"],
  theme: {
    extend: {
      colors: {
        ink: "#11121B",
        surface: "#1B1D2B",
        fault: "#4F1712",
        text: "#D8DAE6",
        marigold: "#F6B73C",
        cornflower: "#9DB2FF",
        coral: "#FF9B85",
      },
      fontFamily: { sans: ["var(--font-archivo)", "sans-serif"] },
    },
  },
};
