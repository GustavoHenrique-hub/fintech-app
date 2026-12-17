// Utilitários de cor para "palcos" pintados com a cor da marca do banco.
//
// Cada banco tem uma cor (roxo do Nubank, amarelo do BB, verde do Next...). Texto
// branco fixo por cima reprova no contraste em várias delas (#F6C000 com branco
// dá 1,7:1). Aqui a cor do texto é escolhida pelo contraste WCAG medido.

function hexParaRgb(hex: string): [number, number, number] | null {
  const h = hex.replace("#", "").trim();
  const cheio = h.length === 3 ? h.split("").map((c) => c + c).join("") : h.slice(0, 6);
  if (!/^[0-9a-f]{6}$/i.test(cheio)) return null;
  return [0, 2, 4].map((i) => parseInt(cheio.slice(i, i + 2), 16)) as [number, number, number];
}

function luminancia([r, g, b]: [number, number, number]): number {
  const c = [r, g, b].map((v) => {
    const x = v / 255;
    return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}

/** Razão de contraste WCAG entre duas cores hex (1 a 21). */
export function contraste(a: string, b: string): number {
  const ra = hexParaRgb(a);
  const rb = hexParaRgb(b);
  if (!ra || !rb) return 1;
  const [x, y] = [luminancia(ra), luminancia(rb)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}

const TINTA = "#141418";
const BRANCO = "#FFFFFF";

/** Branco ou tinta escura: o que tiver mais contraste sobre `fundo`. */
export function corTextoSobre(fundo: string): string {
  return contraste(fundo, BRANCO) >= contraste(fundo, TINTA) ? BRANCO : TINTA;
}

/** Escurece (`fator` > 0) ou clareia (`fator` < 0) a cor, misturando com preto/branco. */
export function misturar(hex: string, fator: number): string {
  const rgb = hexParaRgb(hex);
  if (!rgb) return hex;
  const alvo = fator >= 0 ? 0 : 255;
  const f = Math.min(1, Math.abs(fator));
  return (
    "#" +
    rgb
      .map((v) => Math.round(v + (alvo - v) * f))
      .map((v) => v.toString(16).padStart(2, "0"))
      .join("")
  );
}
