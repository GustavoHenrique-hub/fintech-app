// Configuração do Tailwind CSS.
// O objeto exportado descreve onde procurar classes (`content`), quais cores e
// variáveis fazem parte do design system, e quais plugins habilitar.
// Toda a paleta vem de variáveis CSS (definidas em src/index.css) para que
// trocar o tema seja trivial no futuro.

import type { Config } from "tailwindcss";
import animate from "tailwindcss-animate";

export default {
  // "class" => dark mode ativado quando a classe "dark" estiver no <html>.
  darkMode: ["class"],
  // Glob das fontes de onde o Tailwind extrai as classes utilizadas.
  content: ["./src/**/*.{ts,tsx}", "./index.html"],
  // `hover:` só vale em aparelho com mouse (@media (hover: hover)). No toque,
  // o hover não "gruda" depois do tap: o feedback fica com `active:`.
  future: { hoverOnlyWhenSupported: true },
  prefix: "",
  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: { "2xl": "1400px" },
    },
    extend: {
      // Mapeia tokens semânticos (primary, success, surface-purple, ...) para
      // as variáveis CSS — as cores HSL reais ficam no src/index.css.
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        success: {
          DEFAULT: "hsl(var(--success))",
          foreground: "hsl(var(--success-foreground))",
        },
        warning: {
          DEFAULT: "hsl(var(--warning))",
          foreground: "hsl(var(--warning-foreground))",
        },
        info: "hsl(var(--info))",
        // Tons pastéis usados como fundo de chips/ícones por categoria.
        surface: {
          yellow: "hsl(var(--surface-yellow))",
          purple: "hsl(var(--surface-purple))",
          pink: "hsl(var(--surface-pink))",
          green: "hsl(var(--surface-green))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      screens: { xs: "400px" },
      // Duração por peso (mesma família, mesma duração em todo o app):
      // cor 150 ms · cartão/lista/aba 250 ms · menu/sheet 300–360 ms.
      transitionDuration: { 250: "250ms", 360: "360ms" },
      transitionTimingFunction: { suave: "cubic-bezier(0.2, 0.8, 0.2, 1)" },
      // Keyframes/animações usadas pelos componentes Radix (accordion, etc.).
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
      },
    },
  },
  plugins: [animate],
} satisfies Config;
