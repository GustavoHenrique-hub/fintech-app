// Gerenciar caixinhas: listar, criar, editar e excluir (desativar).
//
// Cada caixinha liga uma categoria de despesa a uma conta escolhida pelo usuário — é
// dessa conta que o valor reservado sai no cálculo do Saldo Livre. O usuário pode usar
// uma categoria existente ou criar uma nova na hora.
//
// Backend: CaixinhaController (POST/PUT/DELETE /caixinhas) e CategoriaController#criar.
import { useEffect, useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Pencil, Plus, Trash2 } from "lucide-react";

import {
  Modal, ModalContent, ModalHeader, ModalTitle, ModalDescription, ModalFooter,
} from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { Combobox } from "@/components/ui/combobox";
import { InputMonetario } from "@/components/ui/input-monetario";
import { Segmentado } from "@/components/ui/segmentado";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { useCaixinhas } from "@/hooks/use-caixinhas";
import { useCategorias } from "@/hooks/use-categorias";
import { toast } from "@/hooks/use-toast";
import { caixinhaService, categoriaService } from "@/services";
import { formatBRL } from "@/lib/format";
import { getIconeCategoria } from "@/lib/categoria-icones";
import { descreverMes, validarFormCaixinha, type FormCaixinha, type MesAno } from "@/lib/caixinhas";
import type { Caixinha, CaixinhaRequest, ContaFinanceira, ResumoCaixinhaItem } from "@/types/api";
import type { ModalControlado, SubmitEvent } from "./tipos";

type Vigencia = "recorrente" | "mes";

interface GerenciarCaixinhasModalProps extends ModalControlado {
  contas: ContaFinanceira[];
  /** Mês exibido: é o mês de início de uma caixinha nova. */
  periodo: MesAno;
  /** Conta em foco na tela: vem pré-selecionada numa caixinha nova. */
  contaPadrao?: ContaFinanceira | null;
  /** Itens do resumo: dão nome às categorias criadas pelo usuário (fora da lista padrão). */
  itensResumo?: ResumoCaixinhaItem[];
}

const FORM_VAZIO: FormCaixinha = {
  contaId: null, categoriaId: null, novaCategoria: "", criarCategoria: false, valorPlanejado: undefined,
};

export function GerenciarCaixinhasModal({
  open, onOpenChange, contas, periodo, contaPadrao, itensResumo = [],
}: GerenciarCaixinhasModalProps) {
  const queryClient = useQueryClient();
  const { data: caixinhas = [], isLoading } = useCaixinhas();
  const { data: categorias = [] } = useCategorias();

  // null = lista; "nova" = formulário vazio; Caixinha = editando.
  const [editando, setEditando] = useState<Caixinha | "nova" | null>(null);
  const [form, setForm] = useState<FormCaixinha>(FORM_VAZIO);
  const [vigencia, setVigencia] = useState<Vigencia>("recorrente");
  const [erro, setErro] = useState<string | null>(null);
  const [confirmandoExclusao, setConfirmandoExclusao] = useState<number | null>(null);

  useEffect(() => {
    if (open) { setEditando(null); setErro(null); setConfirmandoExclusao(null); }
  }, [open]);

  const contasAtivas = useMemo(() => contas.filter((c) => c.ativa && !c.deletedAt), [contas]);
  const nomeConta = useMemo(() => new Map(contas.map((c) => [c.id, c.banco ?? c.nome])), [contas]);

  // Categorias de despesa + as personalizadas que já estão em alguma caixinha.
  const categoriasDespesa = useMemo(() => {
    const mapa = new Map<number, { id: number; code: string; nome: string; icone: string | null; corHex: string | null }>();
    for (const c of categorias) {
      if (c.tipo !== "RECEITA") mapa.set(c.id, { id: c.id, code: c.code, nome: c.nome, icone: c.icone, corHex: c.corHex });
    }
    for (const i of itensResumo) {
      if (!mapa.has(i.categoriaId)) {
        mapa.set(i.categoriaId, {
          id: i.categoriaId, code: i.categoriaCode, nome: i.categoriaNome ?? "Categoria",
          icone: i.categoriaIcone, corHex: i.categoriaCorHex,
        });
      }
    }
    return mapa;
  }, [categorias, itensResumo]);

  const abrirNova = () => {
    setForm({ ...FORM_VAZIO, contaId: contaPadrao?.id ?? contasAtivas[0]?.id ?? null });
    setVigencia("recorrente");
    setErro(null);
    setEditando("nova");
  };

  const abrirEdicao = (c: Caixinha) => {
    setForm({ ...FORM_VAZIO, contaId: c.contaId, categoriaId: c.categoriaId, valorPlanejado: Number(c.valorPlanejado) });
    setVigencia(c.recorrente ? "recorrente" : "mes");
    setErro(null);
    setEditando(c);
  };

  const recarregar = () => {
    queryClient.invalidateQueries({ queryKey: ["resumo-caixinhas"] });
  };

  const mensagemErro = (err: unknown) =>
    (err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? "Tente novamente.";

  const { mutate: salvar, isPending: salvando } = useMutation({
    mutationFn: async () => {
      const conta = contas.find((c) => c.id === form.contaId)!;
      let categoria = form.categoriaId != null ? categoriasDespesa.get(form.categoriaId) : undefined;
      if (form.criarCategoria) {
        const nova = await categoriaService.criar({ nome: form.novaCategoria.trim(), tipo: "GASTO", icone: "tag" });
        categoria = { id: nova.id, code: nova.code, nome: nova.nome, icone: nova.icone, corHex: nova.corHex };
        queryClient.invalidateQueries({ queryKey: ["categorias"] });
      }
      const atual = editando !== "nova" ? editando : null;
      const dto: CaixinhaRequest = {
        contaId: conta.id,
        contaCode: conta.code,
        categoriaId: categoria!.id,
        categoriaCode: categoria!.code,
        valorPlanejado: form.valorPlanejado!,
        recorrente: vigencia === "recorrente",
        // Editar mantém o mês de início; uma nova começa no mês exibido.
        mesReferencia: atual ? atual.mesReferencia : periodo.mes,
        anoReferencia: atual ? atual.anoReferencia : periodo.ano,
        ativa: true,
      };
      return atual ? caixinhaService.atualizar(atual.id, atual.code, dto) : caixinhaService.criar(dto);
    },
    onSuccess: () => {
      recarregar();
      toast.success({ title: editando === "nova" ? "Caixinha criada" : "Caixinha atualizada" });
      setEditando(null);
    },
    onError: (err) => setErro(mensagemErro(err)),
  });

  const { mutate: excluir, isPending: excluindo } = useMutation({
    mutationFn: (c: Caixinha) => caixinhaService.excluir(c.id, c.code),
    onSuccess: () => {
      recarregar();
      setConfirmandoExclusao(null);
      toast.success({ title: "Caixinha excluída", description: "Ela não entra mais no cálculo do mês." });
    },
    onError: (err) => toast.error({ title: "Não foi possível excluir", description: mensagemErro(err) }),
  });

  const handleSubmit = (e: SubmitEvent) => {
    e.preventDefault();
    const problema = validarFormCaixinha(form);
    setErro(problema);
    if (!problema) salvar();
  };

  const emForm = editando !== null;
  const inicio = editando && editando !== "nova"
    ? { mes: editando.mesReferencia, ano: editando.anoReferencia }
    : periodo;

  return (
    <Modal open={open} onOpenChange={onOpenChange}>
      <ModalContent className="sm:max-w-lg">
        <ModalHeader>
          <ModalTitle>
            {!emForm ? "Caixinhas" : editando === "nova" ? "Nova caixinha" : "Editar caixinha"}
          </ModalTitle>
          <ModalDescription>
            {!emForm
              ? "Separe um valor por categoria para cada mês. Já descontamos o que você gastou nela."
              : "Escolha de qual conta o dinheiro vai sair e quanto quer separar por mês."}
          </ModalDescription>
        </ModalHeader>

        {!emForm ? (
          <>
            {isLoading ? (
              <div className="space-y-2">{[0, 1].map((i) => <Skeleton key={i} className="h-14 rounded-xl" />)}</div>
            ) : caixinhas.length === 0 ? (
              <EmptyState
                title="Nenhuma caixinha ainda"
                description="Ex.: R$ 600,00 por mês para Carro, saindo da sua conta principal."
              />
            ) : (
              <ul className="divide-y divide-border rounded-xl border border-border">
                {caixinhas.map((c) => {
                  const cat = categoriasDespesa.get(c.categoriaId);
                  const Icone = getIconeCategoria(cat?.icone);
                  const cor = cat?.corHex ?? "#64748B";
                  const confirmando = confirmandoExclusao === c.id;
                  return (
                    <li key={c.id} className="flex items-center gap-3 px-3 py-2.5">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full" style={{ backgroundColor: `${cor}1F` }}>
                        <Icone className="h-[17px] w-[17px]" style={{ color: cor }} aria-hidden="true" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[14px] font-semibold text-foreground">
                          {cat?.nome ?? "Categoria"} · <span className="money">{formatBRL(c.valorPlanejado)}</span>
                        </p>
                        <p className="truncate text-[12px] text-muted-foreground">
                          {nomeConta.get(c.contaId) ?? "Conta"} ·{" "}
                          {c.recorrente
                            ? `todo mês desde ${descreverMes({ mes: c.mesReferencia, ano: c.anoReferencia })}`
                            : `só em ${descreverMes({ mes: c.mesReferencia, ano: c.anoReferencia })}`}
                        </p>
                      </div>
                      {confirmando ? (
                        <div className="flex shrink-0 gap-1.5">
                          <Button size="sm" variant="ghost" onClick={() => setConfirmandoExclusao(null)} disabled={excluindo}>
                            Manter
                          </Button>
                          <Button size="sm" variant="danger" loading={excluindo} onClick={() => excluir(c)}>
                            Excluir
                          </Button>
                        </div>
                      ) : (
                        <div className="flex shrink-0">
                          <Button size="icon" variant="ghost" aria-label={`Editar caixinha ${cat?.nome ?? ""}`} onClick={() => abrirEdicao(c)}>
                            <Pencil className="h-4 w-4" aria-hidden="true" />
                          </Button>
                          <Button size="icon" variant="ghost" aria-label={`Excluir caixinha ${cat?.nome ?? ""}`} onClick={() => setConfirmandoExclusao(c.id)}>
                            <Trash2 className="h-4 w-4 text-destructive" aria-hidden="true" />
                          </Button>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
            <ModalFooter>
              <Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>Fechar</Button>
              <Button type="button" leftIcon={Plus} onClick={abrirNova} disabled={contasAtivas.length === 0}>
                Nova caixinha
              </Button>
            </ModalFooter>
          </>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div>
              <label className="section-label" htmlFor="caixinha-conta">Conta</label>
              <Combobox
                id="caixinha-conta"
                className="mt-1.5"
                items={contasAtivas.map((c) => ({ id: c.id, label: c.banco ?? c.nome }))}
                value={form.contaId}
                onChange={(id) => setForm((f) => ({ ...f, contaId: id }))}
                placeholder="De qual conta sai o dinheiro?"
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label className="section-label" htmlFor={form.criarCategoria ? "caixinha-nova-categoria" : "caixinha-categoria"}>
                  Categoria
                </label>
                <button
                  type="button"
                  className="text-[13px] font-semibold text-primary hover:underline"
                  onClick={() => setForm((f) => ({ ...f, criarCategoria: !f.criarCategoria }))}
                >
                  {form.criarCategoria ? "Escolher existente" : "Criar nova"}
                </button>
              </div>
              {form.criarCategoria ? (
                <input
                  id="caixinha-nova-categoria"
                  value={form.novaCategoria}
                  onChange={(e) => setForm((f) => ({ ...f, novaCategoria: e.target.value }))}
                  maxLength={100}
                  placeholder="Ex.: Carro"
                  className="mt-1.5 h-11 w-full rounded-xl border border-border bg-card px-3.5 text-[14px] outline-none
                    transition-all placeholder:text-muted-foreground focus:border-primary/40 focus:ring-2 focus:ring-primary/25"
                />
              ) : (
                <Combobox
                  id="caixinha-categoria"
                  className="mt-1.5"
                  items={[...categoriasDespesa.values()].map((c) => ({ id: c.id, label: c.nome }))}
                  value={form.categoriaId}
                  onChange={(id) => setForm((f) => ({ ...f, categoriaId: id }))}
                  placeholder="Escolha uma categoria de despesa"
                />
              )}
            </div>

            <div>
              <label className="section-label" htmlFor="caixinha-valor">Valor por mês</label>
              <InputMonetario
                id="caixinha-valor"
                className="mt-1.5"
                value={form.valorPlanejado}
                onChange={(v) => setForm((f) => ({ ...f, valorPlanejado: v }))}
                placeholder="R$ 0,00"
              />
            </div>

            <div>
              <p className="section-label">Vale para</p>
              <Segmentado<Vigencia>
                className="mt-1.5"
                largo
                rotulo="Vigência da caixinha"
                value={vigencia}
                onChange={setVigencia}
                opcoes={[
                  { value: "recorrente", label: "Todo mês" },
                  { value: "mes", label: "Só um mês" },
                ]}
              />
              <p className="mt-1.5 text-[12px] text-muted-foreground first-letter:uppercase">
                {vigencia === "recorrente" ? `a partir de ${descreverMes(inicio)}` : `apenas em ${descreverMes(inicio)}`}
              </p>
            </div>

            {erro && <p role="alert" className="text-[13px] font-medium text-destructive">{erro}</p>}

            <ModalFooter>
              <Button type="button" variant="secondary" leftIcon={ArrowLeft} onClick={() => setEditando(null)} disabled={salvando}>
                Voltar
              </Button>
              <Button type="submit" loading={salvando}>Salvar</Button>
            </ModalFooter>
          </form>
        )}
      </ModalContent>
    </Modal>
  );
}
