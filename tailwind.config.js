/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./*.{html,js}", "./privacy/**/*.html", "./terms/**/*.html"],
  theme: {
    extend: {
      colors: {
        paper: "#F6F3EB",
        "stone-surface": "#EBE7DC",
        ink: "#0F1E29",
        "ink-muted": "#465661",
        "ink-light-muted": "#B6C2CA",
        rule: "#D6D4CC",
        "rule-dark": "#223645",
        hanada: "#064F6E",
        "hanada-dark": "#12354E",
        "hanada-mist": "#E8EFF2",
        "hanada-light": "#6CB8D6",
        legacy: "#A64B38",
      },
      fontFamily: {
        serif: ['"Newsreader"', "Georgia", "Cambria", '"Times New Roman"', "serif"],
        sans: ['"IBM Plex Sans"', "ui-sans-serif", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
