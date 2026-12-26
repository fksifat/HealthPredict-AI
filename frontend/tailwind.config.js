/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#eff9f6",
          100: "#d8f2ea",
          200: "#afe3d6",
          300: "#7dcebb",
          400: "#41b29e",
          500: "#198a7a",
          600: "#0b7566",
          700: "#095e52",
          800: "#0a4d46",
          900: "#103f3b",
          950: "#062e2b",
        },
        medical: {
          teal: "#0d9488",
          emerald: "#059669",
          indigo: "#4f46e5",
          rose: "#e11d48",
          amber: "#d97706",
        },
      },
      fontFamily: {
        sans: [
          "Inter",
          "system-ui",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "Roboto",
          "sans-serif",
        ],
      },
      animation: {
        "pulse-subtle": "pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite",
      },
    },
  },
  plugins: [],
};
