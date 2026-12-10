interface RGB {
  r: number;
  g: number;
  b: number;
}

export function hexToRgb(hex: string): RGB {
  const clean = hex.replace("#", "").trim();
  if (!/^[0-9a-f]{6}$/i.test(clean)) {
    return { r: 91, g: 60, b: 215 };
  }
  return {
    r: Number.parseInt(clean.slice(0, 2), 16),
    g: Number.parseInt(clean.slice(2, 4), 16),
    b: Number.parseInt(clean.slice(4, 6), 16),
  };
}

export function rgbToHex({ r, g, b }: RGB): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    "#" +
    [clamp(r), clamp(g), clamp(b)]
      .map((n) => n.toString(16).padStart(2, "0"))
      .join("")
      .toUpperCase()
  );
}

export function luminanciaRelativa(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const canal = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * canal(r) + 0.7152 * canal(g) + 0.0722 * canal(b);
}

export function contraste(hexA: string, hexB: string): number {
  const l1 = luminanciaRelativa(hexA);
  const l2 = luminanciaRelativa(hexB);
  const maior = Math.max(l1, l2);
  const menor = Math.min(l1, l2);
  return (maior + 0.05) / (menor + 0.05);
}

/**
 * Seleciona automaticamente branco (#FFFFFF) ou tinta escura (#141418)
 * garantindo o maior contraste WCAG AA/AAA sobre o fundo do banco (Palco).
 */
export function corTextoSobre(fundoHex: string): "#FFFFFF" | "#141418" {
  const cBranco = contraste(fundoHex, "#FFFFFF");
  const cEscuro = contraste(fundoHex, "#141418");
  return cBranco >= cEscuro ? "#FFFFFF" : "#141418";
}

/**
 * Escurece uma cor hex misturando com preto (#000000) em `proporcao` (0..1).
 */
export function misturarComPreto(hex: string, proporcao: number): string {
  const p = Math.max(0, Math.min(1, proporcao));
  const { r, g, b } = hexToRgb(hex);
  return rgbToHex({
    r: r * (1 - p),
    g: g * (1 - p),
    b: b * (1 - p),
  });
}
