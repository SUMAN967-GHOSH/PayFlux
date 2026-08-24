/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx}",
    "./components/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-space-grotesk)", "system-ui", "sans-serif"],
        mono: ["var(--font-jetbrains-mono)", "Menlo", "monospace"],
      },
      colors: {
        void: {
          DEFAULT: "#040812",
          50:  "#0a1020",
          100: "#0d1525",
          200: "#111b2e",
          300: "#162038",
          400: "#1a2640",
        },
        plasma: {
          DEFAULT: "#6366f1",
          light:   "#818cf8",
          dark:    "#4f46e5",
          glow:    "rgba(99,102,241,0.35)",
        },
        neon: {
          DEFAULT: "#10b981",
          light:   "#34d399",
          dim:     "#059669",
          glow:    "rgba(16,185,129,0.30)",
        },
        ember: {
          DEFAULT: "#f43f5e",
          light:   "#fb7185",
          glow:    "rgba(244,63,94,0.30)",
        },
        gold: {
          DEFAULT: "#fbbf24",
          light:   "#fcd34d",
          dim:     "#d97706",
          glow:    "rgba(251,191,36,0.25)",
        },
        glass: {
          border:   "rgba(255,255,255,0.08)",
          surface:  "rgba(255,255,255,0.04)",
          surface2: "rgba(255,255,255,0.07)",
        },
      },
      boxShadow: {
        "glow-plasma":  "0 0 30px rgba(99,102,241,0.4), 0 0 60px rgba(99,102,241,0.15)",
        "glow-neon":    "0 0 20px rgba(16,185,129,0.45), 0 0 50px rgba(16,185,129,0.15)",
        "glow-ember":   "0 0 20px rgba(244,63,94,0.4),  0 0 50px rgba(244,63,94,0.15)",
        "glow-gold":    "0 0 20px rgba(251,191,36,0.4),  0 0 50px rgba(251,191,36,0.15)",
        "card":         "0 4px 6px rgba(0,0,0,0.3), 0 20px 60px rgba(0,0,0,0.5)",
        "card-hover":   "0 8px 12px rgba(0,0,0,0.4), 0 30px 80px rgba(0,0,0,0.6)",
        "inner-glow":   "inset 0 1px 0 rgba(255,255,255,0.06)",
      },
      borderRadius: {
        "2xl": "1rem",
        "3xl": "1.5rem",
        "4xl": "2rem",
      },
      animation: {
        "pulse-ring":   "pulse-ring 2.5s cubic-bezier(0.4,0,0.6,1) infinite",
        "shimmer":      "shimmer 2.2s linear infinite",
        "float":        "float 6s ease-in-out infinite",
        "scan":         "scan 8s linear infinite",
        "slide-up":     "slide-up 0.5s cubic-bezier(0.16,1,0.3,1) forwards",
        "fade-in":      "fade-in 0.4s ease forwards",
        "glow-pulse":   "glow-pulse 3s ease-in-out infinite",
        "blink":        "blink 1.1s step-end infinite",
        "number-up":    "slide-up 0.6s cubic-bezier(0.16,1,0.3,1) forwards",
      },
      keyframes: {
        "pulse-ring": {
          "0%, 100%": { opacity: "1" },
          "50%":       { opacity: "0.4" },
        },
        shimmer: {
          "0%":   { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition:  "200% 0" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%":      { transform: "translateY(-8px)" },
        },
        scan: {
          "0%":   { transform: "translateY(-100%)" },
          "100%": { transform: "translateY(100vh)" },
        },
        "slide-up": {
          "0%":   { opacity: "0", transform: "translateY(16px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "fade-in": {
          "0%":   { opacity: "0" },
          "100%": { opacity: "1" },
        },
        "glow-pulse": {
          "0%, 100%": { opacity: "0.6" },
          "50%":      { opacity: "1" },
        },
        blink: {
          "0%, 100%": { opacity: "1" },
          "50%":      { opacity: "0" },
        },
      },
      backgroundImage: {
        "grid-pattern":
          "linear-gradient(rgba(99,102,241,0.06) 1px,transparent 1px), linear-gradient(90deg,rgba(99,102,241,0.06) 1px,transparent 1px)",
        "shimmer-gradient":
          "linear-gradient(90deg,transparent 0%,rgba(99,102,241,0.15) 50%,transparent 100%)",
        "hero-gradient":
          "radial-gradient(ellipse 80% 50% at 50% -10%, rgba(99,102,241,0.25) 0%, transparent 60%)",
        "card-gradient":
          "linear-gradient(135deg, rgba(255,255,255,0.05) 0%, rgba(255,255,255,0.02) 100%)",
      },
      backgroundSize: {
        "grid": "40px 40px",
      },
    },
  },
  plugins: [],
};
