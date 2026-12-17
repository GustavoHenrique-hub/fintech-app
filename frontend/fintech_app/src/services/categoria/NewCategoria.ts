// POST /categorias — cria nova categoria de transação.
//
// Backend: CategoriaController#criar.
// Request: CriarCategoriaRequestDTO  Response: CategoriaResponseDTO (HTTP 201).
import { api, apiUnwrap } from "../api";
import type { Categoria, CriarCategoriaRequest } from "@/types/api";

/**
 * @param {object} dto CriarCategoriaRequestDTO
 *   { nome, tipo: "receita"|"gasto"|"ambos", icone, corHex, parentId? }
 */
export function criar(dto: CriarCategoriaRequest): Promise<Categoria> {
  return apiUnwrap<Categoria>(api.post("/categorias", dto));
}
