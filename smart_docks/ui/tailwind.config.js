/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: "#1b4332",
          soft: "#d8f3dc",
          accent: "#52b788",
        },
      },
    },
  },
  plugins: [],
};
