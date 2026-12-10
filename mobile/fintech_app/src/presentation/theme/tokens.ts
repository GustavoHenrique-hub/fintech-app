import { vars } from "nativewind";

export interface ThemePalette {
  background: string;
  foreground: string;
  card: string;
  elevated: string;
  secondary: string;
  muted: string;
  mutedForeground: string;
  border: string;
  input: string;
  primary: string;
  primaryPressed: string;
  primaryFg: string;
  accent: string;
  success: string;
  destructive: string;
  warning: string;
  warningFg: string;
  info: string;
  surfacePurple: string;
  surfaceGreen: string;
  surfacePink: string;
  surfaceYellow: string;
  chartReceita: string;
  chartGasto: string;
  chartGrid: string;
}

export const lightPalette: ThemePalette = {
  background: "#F9F9FB",
  foreground: "#17171C",
  card: "#FFFFFF",
  elevated: "#FFFFFF",
  secondary: "#F2F2F5",
  muted: "#ECECEF",
  mutedForeground: "#61616B",
  border: "#E3E3E8",
  input: "#DEDEE3",
  primary: "#5B3CD7",
  primaryPressed: "#4A2EC0",
  primaryFg: "#5B3CD7",
  accent: "#F4DA71",
  success: "#188150",
  destructive: "#CE2722",
  warning: "#F5970A",
  warningFg: "#9B5208",
  info: "#0068D6",
  surfacePurple: "#ECE8FC",
  surfaceGreen: "#DFF6EB",
  surfacePink: "#FCE9E8",
  surfaceYellow: "#FBF3D0",
  chartReceita: "#1E9E62",
  chartGasto: "#CE2722",
  chartGrid: "#E4E4EA",
};

export const darkPalette: ThemePalette = {
  background: "#0C0C10",
  foreground: "#F4F4F7",
  card: "#15151C",
  elevated: "#1E1E28",
  secondary: "#1C1C26",
  muted: "#22222D",
  mutedForeground: "#A0A0AE",
  border: "#282836",
  input: "#303040",
  primary: "#6B4CE6",
  primaryPressed: "#5839D4",
  primaryFg: "#9A82FF",
  accent: "#F6DF80",
  success: "#2ECC7E",
  destructive: "#F25C58",
  warning: "#F7B23B",
  warningFg: "#F7B23B",
  info: "#4DA6FF",
  surfacePurple: "#221B3A",
  surfaceGreen: "#132B21",
  surfacePink: "#30181A",
  surfaceYellow: "#2E2716",
  chartReceita: "#2ECC7E",
  chartGasto: "#F25C58",
  chartGrid: "#282836",
};

export const lightThemeVars = vars({
  "--color-background": "249 249 251",
  "--color-foreground": "23 23 28",
  "--color-card": "255 255 255",
  "--color-elevated": "255 255 255",
  "--color-secondary": "242 242 245",
  "--color-muted": "236 236 239",
  "--color-muted-fg": "97 97 107",
  "--color-border": "227 227 232",
  "--color-input": "222 222 227",
  "--color-primary": "91 60 215",
  "--color-primary-pressed": "74 46 192",
  "--color-primary-fg": "91 60 215",
  "--color-accent": "244 218 113",
  "--color-success": "24 129 80",
  "--color-destructive": "206 39 34",
  "--color-warning": "245 151 10",
  "--color-warning-fg": "155 82 8",
  "--color-info": "0 104 214",
  "--color-surface-purple": "236 232 252",
  "--color-surface-green": "223 246 235",
  "--color-surface-pink": "252 233 232",
  "--color-surface-yellow": "251 243 208",
});

export const darkThemeVars = vars({
  "--color-background": "12 12 16",
  "--color-foreground": "244 244 247",
  "--color-card": "21 21 28",
  "--color-elevated": "30 30 40",
  "--color-secondary": "28 28 38",
  "--color-muted": "34 34 45",
  "--color-muted-fg": "160 160 174",
  "--color-border": "40 40 54",
  "--color-input": "48 48 64",
  "--color-primary": "107 76 230",
  "--color-primary-pressed": "88 57 212",
  "--color-primary-fg": "154 130 255",
  "--color-accent": "246 223 128",
  "--color-success": "46 204 126",
  "--color-destructive": "242 92 88",
  "--color-warning": "247 178 59",
  "--color-warning-fg": "247 178 59",
  "--color-info": "77 166 255",
  "--color-surface-purple": "34 27 58",
  "--color-surface-green": "19 43 33",
  "--color-surface-pink": "48 24 26",
  "--color-surface-yellow": "46 39 22",
});
