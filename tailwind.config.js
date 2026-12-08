/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        navy: { DEFAULT: "#0B192C", light: "#14294A" },
        gold: { DEFAULT: "#F1C40F", dark: "#C9A00A" },
      },
    },
  },
  plugins: [],
};
