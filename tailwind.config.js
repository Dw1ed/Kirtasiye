/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,jsx}", "./components/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#24304a",
        muted: "#64748b",
        line: "#d8e2ef",
        paper: "#f5f8fc",
        nav: "#1e3a5f",
        "nav-soft": "#2f5f8f",
        accent: "#2563eb",
        "accent-strong": "#1d4ed8",
      },
      boxShadow: {
        panel: "0 18px 45px rgba(30, 58, 95, 0.09)",
      },
    },
  },
  plugins: [],
};
