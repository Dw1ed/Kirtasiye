/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,jsx}", "./components/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#202938",
        muted: "#667085",
        line: "#dfe3e8",
        paper: "#f5f6f7",
        nav: "#172033",
        "nav-soft": "#27334a",
        accent: "#16836b",
        "accent-strong": "#116b58",
      },
      boxShadow: {
        panel: "0 4px 16px rgba(23, 32, 51, 0.06)",
      },
    },
  },
  plugins: [],
};
