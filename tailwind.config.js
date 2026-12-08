const defaultTheme = require("tailwindcss/defaultTheme");

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{html,ts}"],
  theme: {
    screens: {
      xs: "320px",
      ...defaultTheme.screens,
    },
    extend: {
      colors: {
        primary: "rgb(var(--color-primary) / <alpha-value>)",
        ink: { DEFAULT: "#12161D", 2: "#3D4552", muted: "#586170" },
        paper: "#F6F7F9",
        rule: { DEFAULT: "#DCDFE5", light: "#ECEEF2", strong: "#C5CAD3" },
        cobalt: { DEFAULT: "#1F4B8F", dark: "#163A70", soft: "#E9EEF6" },
        status: {
          "active-fg": "#0A5A50",
          "active-bg": "#DCF0EC",
          "incubating-fg": "#874A07",
          "incubating-bg": "#FBEAD3",
          "attic-fg": "#3D4552",
          "attic-bg": "#E8EAEE",
        },
        night: {
          DEFAULT: "#12161D",
          text: "#C9CED6",
          muted: "#9AA3B0",
          rule: "#2A303B",
        },
      },
      fontFamily: {
        serif: ["Newsreader", "Georgia", "serif"],
        sans: ["Inter", ...defaultTheme.fontFamily.sans],
        mono: ['"JetBrains Mono"', ...defaultTheme.fontFamily.mono],
      },
      maxWidth: {
        site: "1200px",
      },
    },
  },
  plugins: [],
};
