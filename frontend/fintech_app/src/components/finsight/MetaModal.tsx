// Modal da meta: criar/editar e o detalhe (histórico e ações).
//
// Ações do detalhe — todas mexem no saldo e viram transação (RN-TRX-01):
//   - Aporte extra: guarda além do mês (até o que falta).
//   - Resgatar: tira dinheiro da meta, com justificativa.
//   - Revogar um depósito do mês: devolve à conta de origem, com justificativa (até 3/mês).
//   - Pausar/retomar e encerrar (devolve tudo o que está guardado).
//
// Backend: MetaController.
import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { ArrowLeft, Pause, Pencil, Play, Plus, Undo2, XCircle, ArrowDownToLine } from "lucide-react";

import {
  Modal, ModalContent, ModalHeader, ModalTitle, ModalDescription, ModalFooter,
} from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { Combobox } from "@/components/ui/combobox";
import { DatePicker } from "@/components/ui/date-picker";
import { InputMonetario } from "@/components/ui/input-monetario";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/hooks/use-toast";
import { useDetalheMeta } from "@/hooks/use-metas";
import { useInvalidarFinanceiro } from "@/hooks/use-invalidar-financeiro";
import { metaService } from "@/services";
import { novaChaveIdempotencia } from "@/services/transacao/NewTransacao";
import { formatBRL, formatDataCurta } from "@/lib/format";
import { getIconeCategoria } from "@/lib/categoria-icones";
import {
  ESTADO_MES_META, ICONES_META, TIPO_MOVIMENTO_META, formParaRequest, formatCompetencia, larguraMeta,
  mensagemErroApi, validarFormMeta, validarJustificativa, type FormMeta,
} from "@/lib/metas";
import { cn } from "@/lib/utils";
import type { ContaFinanceira, Meta, MovimentoMeta } from "@/types/api";
import type { ModalControlado, SubmitEvent } from "./tipos";

/** "nova" abre o formulário vazio; uma Meta abre o detalhe. */
export type AlvoMetaModal = Meta | "nova" | null;

interface MetaModalProps extends ModalControlado {
  alvo: AlvoMetaModal;
  contas: ContaFinanceira[];
  contaPadrao?: ContaFinanceira | null;
}

type Acao =
  | { tipo: "aporte" }
  | { tipo: "resgate" }
  | { tipo: "revogar"; mov: MovimentoMeta }
  | { tipo: "encerrar" };

const FORM_VAZIO: FormMeta = {
  contaId: null, nome: "", icone: "target", valorAlvo: undefined, valorMensal: undefined, diaDeposito: 10, dataLimite: undefined,
};

const inputClasse = "mt-1.5 h-11 w-full rounded-xl border border-border bg-card px-3.5 text-[14px] outline-none transition-all " +
  "placeholder:text-muted-foreground focus:border-primary/40 focus:ring-2 focus:ring-primary/25";

export function MetaModal({ open, onOpenChange, alvo, contas, contaPadrao }: MetaModalProps) {
  const invalidar = useInvalidarFinanceiro();
  const contasAtivas = useMemo(() => contas.filter((c) => c.ativa && !c.deletedAt), [contas]);
  const nomeConta = useMemo(() => new Map(contas.map((c) => [c.id, c.banco ?? c.nome])), [contas]);

  // Modo: formulário (nova ou edição) ou detalhe.
  const [editando, setEditando] = useState(false);
  const [form, setForm] = useState<FormMeta>(FORM_VAZIO);
  const [erro, setErro] = useState<string | null>(null);
  const [acao, setAcao] = useState<Acao | null>(null);
  const [valor, setValor] = useState<number | undefined>();
  const [justificativa, setJustificativa] = useState("");
  const [contaDestinoId, setContaDestinoId] = useState<number | null>(null);
  const chave = useRef(novaChaveIdempotencia());

  const metaAlvo = alvo && alvo !== "nova" ? alvo : null;
  const { data: detalhe, isLoading: carregandoDetalhe } = useDetalheMeta(open ? metaAlvo : null);
  const meta = detalhe?.meta ?? metaAlvo;

  useEffect(() => {
    if (!open) return;
    setErro(null); setAcao(null);
    if (alvo === "nova") {
      setForm({ ...FORM_VAZIO, contaId: contaPadrao?.id ?? contasAtivas[0]?.id ?? null });
      setEditando(true);
    } else {
      setEditando(false);
    }
  }, [open, alvo]); // eslint-disable-line react-hooks/exhaustive-deps

  const abrirEdicao = (m: Meta) => {
    setForm({
      contaId: m.contaId, nome: m.nome, icone: m.icone ?? "target", valorAlvo: Number(m.valorAlvo),
      valorMensal: Number(m.valorMensal), diaDeposito: m.diaDeposito,
      dataLimite: m.dataLimite ? new Date(`${m.dataLimite}T00:00:00`) : undefined,
    });
    setErro(null); setAcao(null); setEditando(true);
  };

  const abrirAcao = (a: Acao) => {
    chave.current = novaChaveIdempotencia();
    setValor(undefined); setJustificativa(""); setErro(null);
    setContaDestinoId(a.tipo === "revogar" ? a.mov.contaId : meta?.contaId ?? null);
    setAcao(a);
  };

  const fecharComSucesso = (titulo: string, descricao?: string) => {
    invalidar();
    toast.success({ title: titulo, description: descricao });
  };

  const { mutate: salvar, isPending: salvando } = useMutation({
    mutationFn: () => {
      const conta = contas.find((c) => c.id === form.contaId)!;
      const dto = formParaRequest(form, conta);
      return meta && alvo !== "nova" ? metaService.atualizar(meta.id, meta.code, dto) : metaService.criar(dto);
    },
    onSuccess: (m) => {
      fecharComSucesso(alvo === "nova" ? "Meta criada" : "Meta atualizada",
        alvo === "nova" ? `Todo dia ${m.diaDeposito}, ${formatBRL(m.valorMensal)} vão para ${m.nome}.` : undefined);
      if (alvo === "nova") onOpenChange(false); else setEditando(false);
    },
    onError: (err) => setErro(mensagemErroApi(err)),
  });

  const contaDestino = () => {
    const c = contas.find((x) => x.id === contaDestinoId);
    return c ? { id: c.id, code: c.code } : null;
  };

  const { mutate: executarAcao, isPending: executando } = useMutation({
    mutationFn: async (a: Acao) => {
      const m = meta!;
      switch (a.tipo) {
        case "aporte": return metaService.aportar(m.id, m.code, valor!, chave.current);
        case "resgate": return metaService.resgatar(m.id, m.code, valor!, justificativa.trim(), chave.current);
        case "revogar": return metaService.revogar(m.id, m.code, a.mov.id, a.mov.code, justificativa.trim(), contaDestino(), chave.current);
        case "encerrar": return metaService.encerrar(m.id, m.code, contaDestino());
      }
    },
    onSuccess: (_r, a) => {
      const titulos = {
        aporte: "Aporte guardado", resgate: "Resgate feito", revogar: "Depósito revogado", encerrar: "Meta encerrada",
      } as const;
      fecharComSucesso(titulos[a.tipo], a.tipo === "aporte" ? undefined : "O dinheiro voltou para a conta.");
      setAcao(null);
      if (a.tipo === "encerrar") onOpenChange(false);
    },
    onError: (err) => setErro(mensagemErroApi(err)),
  });

  const { mutate: alternarPausa, isPending: pausando } = useMutation({
    mutationFn: (m: Meta) => (m.status === "PAUSADA" ? metaService.retomar(m.id, m.code) : metaService.pausar(m.id, m.code)),
    onSuccess: (m) => fecharComSucesso(m.status === "PAUSADA" ? "Meta pausada" : "Meta retomada"),
    onError: (err) => toast.error({ title: "Não foi possível alterar", description: mensagemErroApi(err) }),
  });

  const handleSubmit = (e: SubmitEvent) => {
    e.preventDefault();
    const problema = validarFormMeta(form);
    setErro(problema);
    if (!problema) salvar();
  };

  const confirmarAcao = (e: SubmitEvent) => {
    e.preventDefault();
    if (!acao || !meta) return;
    let problema: string | null = null;
    if ((acao.tipo === "aporte" || acao.tipo === "resgate") && (!valor || valor <= 0)) problema = "Informe o valor.";
    else if (acao.tipo === "aporte" && valor! > meta.faltante) problema = `Faltam só ${formatBRL(meta.faltante)} para a meta.`;
    else if (acao.tipo === "resgate" && valor! > meta.valorGuardado) problema = `A meta tem ${formatBRL(meta.valorGuardado)}.`;
    if (!problema && (acao.tipo === "resgate" || acao.tipo === "revogar")) problema = validarJustificativa(justificativa);
    setErro(problema);
    if (!problema) executarAcao(acao);
  };

  const titulo = editando ? (alvo === "nova" ? "Nova meta" : "Editar meta") : meta?.nome ?? "Meta";
  const ativa = meta && (meta.status === "ATIVA" || meta.status === "PAUSADA" || meta.status === "CONCLUIDA");

  return (
    <Modal open={open} onOpenChange={onOpenChange}>
      <ModalContent className="sm:max-w-lg">
        <ModalHeader>
          <ModalTitle>{titulo}</ModalTitle>
          <ModalDescription>
            {editando
              ? "Quanto quer juntar, quanto guardar por mês e de qual conta sai o dinheiro."
              : "Cada mês guardado ou devolvido também aparece nas suas transações."}
          </ModalDescription>
        </ModalHeader>

        {editando ? (
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div>
              <label className="section-label" htmlFor="meta-nome">Nome</label>
              <input id="meta-nome" value={form.nome} maxLength={60} placeholder="Ex.: Carro novo" className={inputClasse}
                onChange={(e) => setForm((f) => ({ ...f, nome: e.target.value }))} />
            </div>

            <div>
              <p className="section-label">Ícone</p>
              <div className="mt-1.5 flex flex-wrap gap-2" role="radiogroup" aria-label="Ícone da meta">
                {ICONES_META.map((nome) => {
                  const Icone = getIconeCategoria(nome);
                  const sel = form.icone === nome;
                  return (
                    <button key={nome} type="button" role="radio" aria-checked={sel} aria-label={nome}
                      onClick={() => setForm((f) => ({ ...f, icone: nome }))}
                      className={cn("flex h-10 w-10 items-center justify-center rounded-full border transition-colors",
                        sel ? "border-primary bg-surface-purple text-primary" : "border-border text-muted-foreground hover:bg-secondary")}>
                      <Icone className="h-[18px] w-[18px]" aria-hidden="true" />
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="section-label" htmlFor="meta-alvo">Valor da meta</label>
                <InputMonetario id="meta-alvo" className="mt-1.5" value={form.valorAlvo} placeholder="R$ 0,00"
                  onChange={(v) => setForm((f) => ({ ...f, valorAlvo: v }))} />
              </div>
              <div>
                <label className="section-label" htmlFor="meta-mensal">Guardar por mês</label>
                <InputMonetario id="meta-mensal" className="mt-1.5" value={form.valorMensal} placeholder="R$ 0,00"
                  onChange={(v) => setForm((f) => ({ ...f, valorMensal: v }))} />
              </div>
            </div>

            <div>
              <label className="section-label" htmlFor="meta-conta">Conta</label>
              <Combobox id="meta-conta" className="mt-1.5"
                items={contasAtivas.map((c) => ({ id: c.id, label: c.banco ?? c.nome }))}
                value={form.contaId} onChange={(id) => setForm((f) => ({ ...f, contaId: id }))}
                placeholder="De qual conta sai o dinheiro?" />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="section-label" htmlFor="meta-dia">Dia do depósito</label>
                <input id="meta-dia" type="number" inputMode="numeric" min={1} max={28} className={inputClasse}
                  value={form.diaDeposito}
                  onChange={(e) => setForm((f) => ({ ...f, diaDeposito: Number(e.target.value) }))} />
              </div>
              <div>
                <label className="section-label" htmlFor="meta-prazo">Prazo (opcional)</label>
                <DatePicker id="meta-prazo" className="mt-1.5" value={form.dataLimite}
                  onChange={(d) => setForm((f) => ({ ...f, dataLimite: d }))} placeholder="Sem prazo" />
              </div>
            </div>
            <p className="text-[12px] text-muted-foreground">
              Se você não marcar o mês até o dia {form.diaDeposito || "—"}, guardamos automaticamente e avisamos você.
            </p>

            {erro && <p role="alert" className="text-[13px] font-medium text-destructive">{erro}</p>}

            <ModalFooter>
              <Button type="button" variant="secondary" leftIcon={alvo === "nova" ? undefined : ArrowLeft} disabled={salvando}
                onClick={() => (alvo === "nova" ? onOpenChange(false) : setEditando(false))}>
                {alvo === "nova" ? "Cancelar" : "Voltar"}
              </Button>
              <Button type="submit" loading={salvando}>{alvo === "nova" ? "Criar meta" : "Salvar"}</Button>
            </ModalFooter>
          </form>
        ) : !meta ? (
          <Skeleton className="h-48 rounded-xl" />
        ) : acao ? (
          <form onSubmit={confirmarAcao} noValidate className="space-y-4">
            <p className="text-[14px] font-semibold text-foreground">
              {acao.tipo === "aporte" && "Aporte extra"}
              {acao.tipo === "resgate" && `Resgatar de ${meta.nome} (tem ${formatBRL(meta.valorGuardado)})`}
              {acao.tipo === "revogar" &&
                `Revogar o depósito de ${formatCompetencia(acao.mov.competencia, true)} (${formatBRL(acao.mov.valor)})`}
              {acao.tipo === "encerrar" &&
                (meta.valorGuardado > 0
                  ? `Encerrar ${meta.nome} e devolver ${formatBRL(meta.valorGuardado)}`
                  : `Encerrar ${meta.nome}`)}
            </p>

            {(acao.tipo === "aporte" || acao.tipo === "resgate") && (
              <div>
                <label className="section-label" htmlFor="meta-acao-valor">Valor</label>
                <InputMonetario id="meta-acao-valor" className="mt-1.5" value={valor} onChange={setValor} placeholder="R$ 0,00" autoFocus />
                {acao.tipo === "aporte" && (
                  <p className="mt-1 text-[12px] text-muted-foreground">
                    Sai de {nomeConta.get(meta.contaId) ?? "sua conta"}. Faltam {formatBRL(meta.faltante)}.
                  </p>
                )}
              </div>
            )}

            {(acao.tipo === "resgate" || acao.tipo === "revogar" || (acao.tipo === "encerrar" && meta.valorGuardado > 0)) && (
              <div>
                <label className="section-label" htmlFor="meta-destino">Devolver para</label>
                <Combobox id="meta-destino" className="mt-1.5"
                  items={contasAtivas.map((c) => ({ id: c.id, label: c.banco ?? c.nome }))}
                  value={contaDestinoId} onChange={setContaDestinoId} placeholder="Conta" />
              </div>
            )}

            {(acao.tipo === "resgate" || acao.tipo === "revogar") && (
              <div>
                <label className="section-label" htmlFor="meta-justificativa">Por quê?</label>
                <textarea id="meta-justificativa" value={justificativa} maxLength={280} rows={3}
                  onChange={(e) => setJustificativa(e.target.value)}
                  placeholder="Ex.: precisei pagar o conserto do carro"
                  className="mt-1.5 w-full resize-none rounded-xl border border-border bg-card px-3.5 py-2.5 text-[14px] outline-none
                    transition-all placeholder:text-muted-foreground focus:border-primary/40 focus:ring-2 focus:ring-primary/25" />
                <p className="mt-1 text-right text-[11px] text-muted-foreground">{justificativa.trim().length}/280</p>
              </div>
            )}

            {acao.tipo === "revogar" && (
              <p className="text-[12px] text-muted-foreground">
                O mês volta a ficar desmarcado. Você ainda pode revogar {meta.revogacoesRestantesNoMes - 1 < 0 ? 0 : meta.revogacoesRestantesNoMes - 1} vez(es) este mês depois desta.
              </p>
            )}

            {erro && <p role="alert" className="text-[13px] font-medium text-destructive">{erro}</p>}

            <ModalFooter>
              <Button type="button" variant="secondary" leftIcon={ArrowLeft} onClick={() => setAcao(null)} disabled={executando}>Voltar</Button>
              <Button type="submit" variant={acao.tipo === "aporte" ? "primary" : "danger"} loading={executando}>
                {acao.tipo === "aporte" ? "Guardar" : acao.tipo === "resgate" ? "Resgatar" : acao.tipo === "revogar" ? "Revogar" : "Encerrar"}
              </Button>
            </ModalFooter>
          </form>
        ) : (
          <div className="space-y-4">
            {/* Progresso */}
            <div>
              <div className="flex items-baseline justify-between gap-2">
                <p className="money text-[22px] font-extrabold text-foreground">{formatBRL(meta.valorGuardado)}</p>
                <p className="text-[13px] text-muted-foreground">de {formatBRL(meta.valorAlvo)}</p>
              </div>
              <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-secondary">
                <div className="h-full rounded-full" style={{ width: `${larguraMeta(meta.percentual)}%`, backgroundColor: meta.corHex ?? "#7C3AED" }} />
              </div>
              <dl className="mt-3 grid grid-cols-2 gap-2 text-[12px]">
                <div className="rounded-xl bg-secondary p-2.5">
                  <dt className="text-muted-foreground">Por mês</dt>
                  <dd className="font-semibold text-foreground">{formatBRL(meta.valorMensal)} · dia {meta.diaDeposito}</dd>
                </div>
                <div className="rounded-xl bg-secondary p-2.5">
                  <dt className="text-muted-foreground">Conta</dt>
                  <dd className="truncate font-semibold text-foreground">{nomeConta.get(meta.contaId) ?? "—"}</dd>
                </div>
                <div className="rounded-xl bg-secondary p-2.5">
                  <dt className="text-muted-foreground">Previsão</dt>
                  <dd className="font-semibold text-foreground">
                    {meta.status === "CONCLUIDA" ? "Alcançada" : meta.previsaoConclusao ? formatCompetencia(meta.previsaoConclusao, true) : "—"}
                  </dd>
                </div>
                <div className="rounded-xl bg-secondary p-2.5">
                  <dt className="text-muted-foreground">Prazo</dt>
                  <dd className={cn("font-semibold", meta.noPrazo === false ? "text-warning-foreground" : "text-foreground")}>
                    {meta.dataLimite ? formatDataCurta(meta.dataLimite) : "Sem prazo"}
                    {meta.noPrazo === false && meta.valorMensalParaPrazo != null && ` · precisa ${formatBRL(meta.valorMensalParaPrazo)}/mês`}
                  </dd>
                </div>
              </dl>
            </div>

            {/* Meses */}
            {meta.competencias.length > 0 && (
              <div>
                <p className="section-label">Meses</p>
                <ol className="mt-1.5 grid grid-cols-6 gap-1.5 sm:grid-cols-8">
                  {meta.competencias.slice(-16).map((c) => (
                    <li key={c.competencia} title={ESTADO_MES_META[c.estado].rotulo}
                      className="flex flex-col items-center gap-1 rounded-lg bg-secondary/60 py-1.5">
                      <span className={cn("h-2 w-2 rounded-full", ESTADO_MES_META[c.estado].faixa)} aria-hidden="true" />
                      <span className="text-[10px] text-muted-foreground">{formatCompetencia(c.competencia)}</span>
                      <span className="sr-only">{ESTADO_MES_META[c.estado].rotulo}</span>
                    </li>
                  ))}
                </ol>
              </div>
            )}

            {/* Histórico */}
            <div>
              <p className="section-label">Histórico</p>
              {carregandoDetalhe ? (
                <Skeleton className="mt-1.5 h-24 rounded-xl" />
              ) : !detalhe || detalhe.movimentos.length === 0 ? (
                <p className="mt-1.5 text-[13px] text-muted-foreground">Nada guardado ainda.</p>
              ) : (
                <ul className="mt-1.5 max-h-56 divide-y divide-border overflow-y-auto rounded-xl border border-border">
                  {detalhe.movimentos.map((mov) => {
                    const entrada = mov.tipo === "DEPOSITO_MENSAL" || mov.tipo === "APORTE";
                    const revogado = !!mov.revogadoEm;
                    const podeRevogar = mov.tipo === "DEPOSITO_MENSAL" && !revogado && meta.revogacoesRestantesNoMes > 0 && ativa;
                    return (
                      <li key={mov.id} className="flex items-center gap-3 px-3 py-2">
                        <div className="min-w-0 flex-1">
                          <p className={cn("text-[13px] font-semibold", revogado ? "text-muted-foreground line-through" : "text-foreground")}>
                            {TIPO_MOVIMENTO_META[mov.tipo]} · {formatCompetencia(mov.competencia)}
                            {mov.automatico && <span className="ml-1.5 rounded bg-surface-purple px-1.5 py-px text-[10px] text-primary">automático</span>}
                          </p>
                          <p className="truncate text-[11px] text-muted-foreground">
                            {formatDataCurta(mov.criadoEm)}{mov.justificativa ? ` · ${mov.justificativa}` : ""}
                          </p>
                        </div>
                        <span className={cn("money shrink-0 text-[13px] font-semibold", entrada ? "text-success" : "text-destructive")}>
                          {entrada ? "+" : "−"}{formatBRL(mov.valor)}
                        </span>
                        {podeRevogar && (
                          <Button size="icon" variant="ghost" aria-label={`Revogar depósito de ${formatCompetencia(mov.competencia, true)}`}
                            title="Revogar" onClick={() => abrirAcao({ tipo: "revogar", mov })}>
                            <Undo2 className="h-4 w-4" aria-hidden="true" />
                          </Button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {ativa && (
              <div className="flex flex-wrap gap-2">
                {meta.status !== "CONCLUIDA" && (
                  <Button size="sm" variant="secondary" leftIcon={Plus} onClick={() => abrirAcao({ tipo: "aporte" })}>Aporte</Button>
                )}
                {meta.valorGuardado > 0 && (
                  <Button size="sm" variant="secondary" leftIcon={ArrowDownToLine} onClick={() => abrirAcao({ tipo: "resgate" })}>Resgatar</Button>
                )}
                {meta.status !== "CONCLUIDA" && (
                  <Button size="sm" variant="secondary" leftIcon={meta.status === "PAUSADA" ? Play : Pause}
                    loading={pausando} onClick={() => alternarPausa(meta)}>
                    {meta.status === "PAUSADA" ? "Retomar" : "Pausar"}
                  </Button>
                )}
                <Button size="sm" variant="secondary" leftIcon={Pencil} onClick={() => abrirEdicao(meta)}>Editar</Button>
                <Button size="sm" variant="ghost" leftIcon={XCircle} onClick={() => abrirAcao({ tipo: "encerrar" })}>Encerrar</Button>
              </div>
            )}

            <ModalFooter>
              <Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>Fechar</Button>
            </ModalFooter>
          </div>
        )}
      </ModalContent>
    </Modal>
  );
}
