import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Material Design 3 Semantic Tokens
        m3: {
          primary: "var(--color-primary, #07364B)",
          onPrimary: "var(--color-on-primary, #FFFFFF)",
          primaryContainer: "var(--color-primary-container, #D8EAF2)",
          onPrimaryContainer: "var(--color-on-primary-container, #10394D)",

          secondary: "var(--color-secondary, #006B36)",
          onSecondary: "var(--color-on-secondary, #FFFFFF)",
          secondaryContainer: "var(--color-secondary-container, #D6F5E1)",
          onSecondaryContainer: "var(--color-on-secondary-container, #00210C)",

          tertiary: "var(--color-tertiary, #785900)",
          onTertiary: "var(--color-on-tertiary, #FFFFFF)",
          tertiaryContainer: "var(--color-tertiary-container, #FFF0C2)",
          onTertiaryContainer: "var(--color-on-tertiary-container, #261A00)",

          surface: "var(--color-surface, #FFFFFF)",
          surfaceLow: "var(--color-surface-container-low, #F6F7F8)",
          background: "var(--color-background, #FBFAF7)",
          onSurface: "var(--color-on-surface, #172B3A)",
          onSurfaceVariant: "var(--color-on-surface-variant, #586979)",
          outline: "var(--color-outline, #DDE3E8)",
          outlineVariant: "var(--color-outline-variant, #EDF1F4)",

          error: "var(--color-error, #BA1A1A)",
          onError: "var(--color-on-error, #FFFFFF)",
          errorContainer: "var(--color-error-container, #FFDAD6)",
          onErrorContainer: "var(--color-on-error-container, #410002)",
        },

        // MTI Institutional Brand Palette
        mti: {
          navy: "#07364B",
          navyDark: "#052635",
          navyLight: "#0B4C69",
          navyContainer: "#D8EAF2",
          green: "#006B36",
          greenDark: "#004D25",
          greenLight: "#009747",
          greenContainer: "#D6F5E1",
          gold: "#785900",
          goldDark: "#5B4300",
          goldLight: "#FFB914",
          goldContainer: "#FFF0C2",
        },

        // Unified & Backwards-Compatible 'intelly' Token Map
        intelly: {
          bg: "var(--color-background, #FBFAF7)",
          canvas: "var(--color-background, #FBFAF7)",
          surface: "var(--color-surface, #FFFFFF)",
          subtle: "var(--color-surface-container-low, #F6F7F8)",
          border: "var(--color-outline, #DDE3E8)",
          borderSubtle: "var(--color-outline-variant, #EDF1F4)",
          sidebar: "var(--color-sidebar, #07364B)",
          darkNav: "var(--color-sidebar-dark, #052635)",
          dark: "var(--color-primary, #07364B)",
          textMain: "var(--color-on-surface, #172B3A)",
          textMuted: "var(--color-on-surface-variant, #586979)",
          muted: "var(--color-on-surface-variant, #586979)",
          button: "var(--color-primary, #07364B)",

          // Tonal semantic mappings for legacy accents
          cardYellow: "var(--color-tertiary-container, #FFF0C2)",
          yellow: "#FFE382",
          yellowDark: "#785900",

          cardBlue: "var(--color-primary-container, #D8EAF2)",
          blue: "#D8EAF2",
          blueDark: "#07364B",

          cardPink: "#FFE4EF",
          pink: "#FFE4EF",
          pinkDark: "#BA1A1A",

          cardGreen: "var(--color-secondary-container, #D6F5E1)",
          green: "#D6F5E1",
          greenDark: "#006B36",

          terracotta: "#EE6A49",
          terracottaDark: "#BA1A1A",

          lavender: "#EAE4FF",
          lavenderDark: "#5B4300",

          seafoam: "#85CCBE",
          seafoamDark: "#006B36",
        },
      },
      fontFamily: {
        sans: [
          "var(--font-noto-sans)",
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "BlinkMacSystemFont",
          '"Segoe UI"',
          "Roboto",
          '"Helvetica Neue"',
          "Arial",
          '"Noto Sans"',
          "sans-serif",
          '"Apple Color Emoji"',
          '"Segoe UI Emoji"',
          '"Segoe UI Symbol"',
        ],
        arabic: [
          "var(--font-noto-arabic)",
          "Traditional Arabic",
          "Amiri",
          "Tahoma",
          "sans-serif",
        ],
      },
      borderRadius: {
        // Material Design 3 Curvature Scale
        "m3-sm": "8px",
        "m3-md": "12px",
        "m3-card": "16px",
        "m3-large": "24px",
        "m3-full": "9999px",

        // Harmonized tokens for legacy aliases
        "bento-sm": "12px",
        "bento-md": "16px",
        "bento-lg": "24px",
        "bento-xl": "24px",
        "4xl": "1.5rem",
        "5xl": "2rem",
      },
      boxShadow: {
        "m3-1": "var(--shadow-m3-1)",
        "m3-2": "var(--shadow-m3-2)",
        "m3-3": "var(--shadow-m3-3)",
        "m3-card": "0 1px 3px 0 rgba(7, 54, 75, 0.05), 0 1px 2px -1px rgba(7, 54, 75, 0.03)",
        bento: "var(--shadow-bento)",
        "bento-hover": "var(--shadow-bento-hover)",
        floating: "var(--shadow-floating-nav)",
        "pill-active": "var(--shadow-pill-active)",
        "card-deck": "-2px 4px 12px rgba(0, 0, 0, 0.05)",
      },
    },
  },
  plugins: [],
};
export default config;

