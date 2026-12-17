// Telefone: países (DDI), parse, montagem e formatação.
//
// No banco o telefone é texto E.164 puro, sem parênteses, espaços ou traços:
// "+5511987654321". A máscara "(11) 98765-4321" existe só na tela.

export interface Pais {
  id: string;
  nome: string;
  ddi: string;
}

export const PAISES: Pais[] = [
  { id: "BR", nome: "Brasil",         ddi: "55" },
  { id: "PT", nome: "Portugal",       ddi: "351" },
  { id: "US", nome: "Estados Unidos", ddi: "1" },
  { id: "CA", nome: "Canadá",         ddi: "1" },
  { id: "AR", nome: "Argentina",      ddi: "54" },
  { id: "UY", nome: "Uruguai",        ddi: "598" },
  { id: "PY", nome: "Paraguai",       ddi: "595" },
  { id: "CL", nome: "Chile",          ddi: "56" },
  { id: "CO", nome: "Colômbia",       ddi: "57" },
  { id: "PE", nome: "Peru",           ddi: "51" },
  { id: "MX", nome: "México",         ddi: "52" },
  { id: "ES", nome: "Espanha",        ddi: "34" },
  { id: "FR", nome: "França",         ddi: "33" },
  { id: "IT", nome: "Itália",         ddi: "39" },
  { id: "DE", nome: "Alemanha",       ddi: "49" },
  { id: "GB", nome: "Reino Unido",    ddi: "44" },
  { id: "JP", nome: "Japão",          ddi: "81" },
];

export const BRASIL = PAISES[0];

/**
 * Separa um telefone salvo em país + número nacional (só dígitos). Aceita E.164
 * e formatos antigos ("(11) 98765-4321", "+55 11 9 8765-4321"); sem DDI, assume Brasil.
 */
export function parseTelefone(valor: string | null | undefined): { pais: Pais; numero: string } {
  const texto = (valor ?? "").trim();
  const digitos = texto.replace(/\D/g, "");
  if (!digitos) return { pais: BRASIL, numero: "" };

  const temDdi = texto.startsWith("+")
    || ((digitos.length === 12 || digitos.length === 13) && digitos.startsWith("55"));
  if (temDdi) {
    // Maior prefixo vence ("351" antes de "3"); empate fica com o primeiro da lista.
    const pais = [...PAISES]
      .sort((a, b) => b.ddi.length - a.ddi.length)
      .find((p) => digitos.startsWith(p.ddi));
    if (pais) return { pais, numero: digitos.slice(pais.ddi.length) };
  }
  return { pais: BRASIL, numero: digitos };
}

/** Monta o valor salvo: "+<DDI><número>", ou "" sem número. */
export function montarTelefone(pais: Pais, numero: string): string {
  return numero ? `+${pais.ddi}${numero}` : "";
}

/** Formata um telefone salvo para exibição: "+55 (11) 98765-4321". */
export function formatarTelefone(valor: string | null | undefined): string {
  const { pais, numero } = parseTelefone(valor);
  if (!numero) return "";
  if (pais.id === "BR" && (numero.length === 10 || numero.length === 11)) {
    const meio = numero.length - 4;
    return `+55 (${numero.slice(0, 2)}) ${numero.slice(2, meio)}-${numero.slice(meio)}`;
  }
  return `+${pais.ddi} ${numero}`;
}

/** Número completo? Brasil exige DDD + 8 ou 9 dígitos. */
export function telefoneValido(valor: string | null | undefined): boolean {
  const { pais, numero } = parseTelefone(valor);
  if (pais.id === "BR") return numero.length === 10 || numero.length === 11;
  return numero.length >= 6;
}
