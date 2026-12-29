/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./components/**/*.{js,jsx}", "./app/**/*.{js,jsx}", "./data/**/*.js"],
  theme: {
    extend: {
      fontFamily: { sans: ["var(--font-archivo)", "sans-serif"] },
    },
  },
};
