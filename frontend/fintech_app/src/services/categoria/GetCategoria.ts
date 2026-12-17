// GET endpoints do recurso /categorias.
//
// Backend: CategoriaController. Response: CategoriaResponseDTO.
// Usa enum TipoCategoria (receita | gasto | ambos).
import { api, apiUnwrap } from "../api";
import type { Categoria } from "@/types/api";

/** Lista as categorias padrão do sistema. */
export function listarPadrao(): Promise<Categoria[]> {
  return apiUnwrap<Categoria[]>(api.get("/categorias/padrao"));
}

/** Busca uma categoria pela chave composta (id, code). */
export function buscarPorChave(id: number, code: string): Promise<Categoria> {
  return apiUnwrap<Categoria>(api.get(`/categorias/${id}/${code}`));
}
