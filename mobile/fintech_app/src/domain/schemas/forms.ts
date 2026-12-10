import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().email("Informe um e-mail válido."),
  senha: z.string().min(1, "Informe sua senha."),
});

export const cadastroPasso1Schema = z.object({
  nome: z.string().trim().min(3, "Informe seu nome completo (mínimo 3 letras)."),
  email: z.string().trim().email("Informe um e-mail válido."),
  dataNascimento: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Use o formato AAAA-MM-DD (ex: 1998-05-14)."),
});

export const cadastroPasso2Schema = z
  .object({
    senha: z.string().min(8, "A senha precisa ter pelo menos 8 caracteres."),
    confirmarSenha: z.string().min(1, "Confirme sua senha."),
  })
  .refine((data) => data.senha === data.confirmarSenha, {
    message: "As senhas não coincidem.",
    path: ["confirmarSenha"],
  });

export const novoLancamentoSchema = z.object({
  valor: z.number().positive("Informe um valor maior que zero."),
  categoriaId: z.number().int().positive("Escolha uma categoria."),
  descricao: z.string().trim().max(120, "Máximo de 120 caracteres.").optional(),
  dataTransacao: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida."),
});

export const novaCaixinhaSchema = z.object({
  categoriaId: z.number().int().positive("Escolha uma categoria."),
  valorPlanejado: z.number().positive("Defina um valor maior que zero."),
  debitoAutomatico: z.boolean().default(false),
  diaDebito: z.number().int().min(1).max(28).nullable().optional(),
});

export const novaMetaSchema = z
  .object({
    nome: z.string().trim().min(3, "Dê um nome com pelo menos 3 caracteres.").max(60),
    valorAlvo: z.number().positive("Informe o valor-alvo da meta."),
    valorMensal: z.number().positive("Informe quanto pretende guardar por mês."),
    diaDeposito: z.number().int().min(1, "Escolha um dia entre 1 e 28.").max(28, "Escolha um dia entre 1 e 28."),
    dataLimite: z.string().nullable().optional(),
  })
  .refine((d) => d.valorMensal <= d.valorAlvo, {
    message: "O valor mensal não pode ser maior que o valor-alvo.",
    path: ["valorMensal"],
  });
