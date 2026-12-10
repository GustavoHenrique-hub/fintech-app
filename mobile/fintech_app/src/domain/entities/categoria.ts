export type TipoCategoria = "RECEITA" | "GASTO" | "AMBOS";
export type NaturezaCategoria = "FIXO" | "VARIAVEL";

export interface Categoria {
  id: number;
  code: string;
  nome: string;
  tipo: TipoCategoria;
  icone?: string | null;
  corHex?: string | null;
  padrao: boolean;
  natureza?: NaturezaCategoria | null;
  sistema?: boolean;
}

export interface CriarCategoriaInput {
  nome: string;
  tipo: TipoCategoria;
  icone?: string;
  corHex?: string;
  natureza?: NaturezaCategoria;
}
