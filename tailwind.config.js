/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./components/**/*.{js,jsx}", "./app/**/*.{js,jsx}", "./data/**/*.js"],
  theme: {
    extend: {
      colors: {
        ink: "#0C211D",
        surface: "#14312B",
        fault: "#4F1712",
        text: "#E4F1EA",
        mint: "#A9DFC4",
        marigold: "#F6B73C",
        cornflower: "#9DB2FF",
        coral: "#FF9B85",
      },
      fontFamily: { sans: ["var(--font-archivo)", "sans-serif"] },
    },
  },
};
