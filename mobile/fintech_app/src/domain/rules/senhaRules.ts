import { API_LIMITS } from "../../core/constants/apiLimits";
import type { UploadExtratoFile } from "../entities";

export type NivelForcaSenha = "vazia" | "fraca" | "media" | "boa" | "forte";

export interface ForcaSenhaResultado {
  nivel: NivelForcaSenha;
  pontuacao: number; // 0..4
  rotulo: string;
  requisitos: {
    minCaracteres: boolean;
    maiuscula: boolean;
    numero: boolean;
    especial: boolean;
  };
}

export function classificarForcaSenha(senha: string): ForcaSenhaResultado {
  const requisitos = {
    minCaracteres: senha.length >= 8,
    maiuscula: /[A-Z]/.test(senha),
    numero: /\d/.test(senha),
    especial: /[^A-Za-z0-9]/.test(senha),
  };

  if (!senha) {
    return { nivel: "vazia", pontuacao: 0, rotulo: "", requisitos };
  }

  let pontos = 0;
  if (requisitos.minCaracteres) pontos += 1;
  if (requisitos.maiuscula) pontos += 1;
  if (requisitos.numero) pontos += 1;
  if (requisitos.especial || senha.length >= 12) pontos += 1;

  if (pontos <= 1) return { nivel: "fraca", pontuacao: 1, rotulo: "Fraca", requisitos };
  if (pontos === 2) return { nivel: "media", pontuacao: 2, rotulo: "Média", requisitos };
  if (pontos === 3) return { nivel: "boa", pontuacao: 3, rotulo: "Boa", requisitos };
  return { nivel: "forte", pontuacao: 4, rotulo: "Forte", requisitos };
}

export function validarUploadExtrato(file: UploadExtratoFile): { valid: true } | { valid: false; reason: string } {
  const name = (file.name ?? "").trim();
  if (!name) {
    return { valid: false, reason: "Nome do arquivo inválido." };
  }
  if (name.length > 255) {
    return { valid: false, reason: "O nome do arquivo é muito longo (máximo 255 caracteres)." };
  }
  const lower = name.toLowerCase();
  const hasAllowedExt = API_LIMITS.ALLOWED_EXTRATO_EXTENSIONS.some((ext) => lower.endsWith(ext));
  if (!hasAllowedExt) {
    return {
      valid: false,
      reason: "Formato não suportado. Envie arquivos PDF, CSV, TXT, XLS ou XLSX.",
    };
  }
  if (typeof file.size === "number" && file.size > API_LIMITS.MAX_UPLOAD_BYTES) {
    return {
      valid: false,
      reason: "O arquivo excede o limite de 10 MB.",
    };
  }
  return { valid: true };
}
