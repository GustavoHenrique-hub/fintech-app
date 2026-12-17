import { useState } from "react";
import { Search, CheckCircle2, X } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Modal, ModalContent, ModalHeader, ModalTitle, ModalDescription,
  ModalFooter, ModalClose,
} from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { InputMonetario } from "@/components/ui/input-monetario";
import { bancoService, contaFinanceiraService } from "@/services";
import { useAuth } from "@/context/AuthContext";
import { getBancoLogoUrl, getBancoColor } from "@/lib/banco-utils";
import { toast } from "@/hooks/use-toast";
import { SkeletonRow } from "@/components/ui/skeleton";
import type { ModalControlado } from "./tipos";
import { corTextoSobre } from "@/lib/cor";
import type { Banco, ContaFinanceiraRequest, TipoConta } from "@/types/api";

const TIPOS_CONTA: { value: TipoConta; label: string }[] = [
  { value: "corrente",     label: "Corrente" },
  { value: "poupanca",     label: "Poupança" },
  { value: "cartao",       label: "Cartão" },
  { value: "investimento", label: "Investimento" },
  { value: "dinheiro",     label: "Dinheiro" },
];

function BancoLogo({ nome, size = 32 }: { nome: string | null | undefined; size?: number }) {
  const [erro, setErro] = useState(false);
  const url = getBancoLogoUrl(nome);
  const cor = getBancoColor(nome);

  if (!url || erro) {
    return (
      <div
        className="rounded-xl flex items-center justify-center font-extrabold shrink-0"
        style={{ width: size, height: size, backgroundColor: cor, color: corTextoSobre(cor), fontSize: size * 0.38 }}
      >
        {(nome ?? "B")[0].toUpperCase()}
      </div>
    );
  }
  return (
    <img
      src={url} alt={nome ?? ""} onError={() => setErro(true)}
      className="rounded-xl object-contain bg-white p-1 shrink-0"
      style={{ width: size, height: size }}
    />
  );
}

export function VincularBancoModal({ open, onOpenChange }: ModalControlado) {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [busca, setBusca]                       = useState("");
  const [bancoSelecionado, setBancoSelecionado] = useState<Banco | null>(null);
  const [tipo, setTipo]                         = useState<TipoConta>("corrente");
  const [saldoInicial, setSaldoInicial]         = useState<number | undefined>(undefined);

  const reset = () => {
    setBusca("");
    setBancoSelecionado(null);
    setTipo("corrente");
    setSaldoInicial(undefined);
  };

  const { data: bancos = [], isLoading } = useQuery({
    queryKey: ["bancos"],
    queryFn: () => bancoService.listar(),
    enabled: open,
    staleTime: Infinity,
  });

  const bancosFiltrados = bancos.filter((b) =>
    !busca.trim() || b.nome?.toLowerCase().includes(busca.trim().toLowerCase()),
  );

  const { mutate: criar, isPending } = useMutation({
    mutationFn: (dto: ContaFinanceiraRequest) => contaFinanceiraService.criar(dto),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["contas", user?.idUsuario] });
      queryClient.invalidateQueries({ queryKey: ["snapshots", user?.idUsuario] });
      toast.success({
        title: "Banco vinculado",
        description: `${bancoSelecionado?.nome} foi adicionado com sucesso.`,
      });
      reset();
      onOpenChange(false);
    },
    onError: (err) => {
      toast.error({
        title: "Erro ao vincular banco",
        description: err?.response?.data?.message ?? "Tente novamente.",
      });
    },
  });

  const handleSubmit = () => {
    if (!bancoSelecionado || !user) return;
    // ContaFinanceiraRequestDTO exige bancoCode (@NotBlank @Size 6) além de bancoId.
    // A conta não tem `nome` próprio no backend, então não o enviamos.
    criar({
      usuarioId:    user.idUsuario,
      usuarioCode:  user.usuarioCode,
      bancoId:      bancoSelecionado.id,
      bancoCode:    bancoSelecionado.code,
      tipo,
      saldoInicial: saldoInicial ?? 0,
      padrao:       false,
    });
  };

  return (
    <Modal open={open} onOpenChange={(v) => { if (!v) reset(); onOpenChange(v); }}>
      <ModalContent className="max-w-[480px]">
        <ModalHeader>
          <ModalTitle>Vincular banco</ModalTitle>
          <ModalDescription>
            Selecione sua instituição financeira e o tipo de conta.
          </ModalDescription>
        </ModalHeader>

        <div className="px-1 space-y-4">

          {/* Busca */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" strokeWidth={2.25} />
            <input
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar banco..."
              className="w-full h-10 pl-8 pr-8 rounded-xl bg-secondary border border-transparent text-[13.5px] outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-primary/25 focus:border-primary/30 transition-all"
            />
            {busca && (
              <button onClick={() => setBusca("")} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                <X className="w-3.5 h-3.5" strokeWidth={2.25} />
              </button>
            )}
          </div>

          {/* Lista de bancos */}
          <div className="max-h-[220px] overflow-y-auto rounded-2xl border border-border divide-y divide-border bg-card">
            {isLoading ? (
              <>
                <SkeletonRow />
                <SkeletonRow />
                <SkeletonRow />
                <SkeletonRow />
              </>
            ) : bancosFiltrados.length === 0 ? (
              <div className="py-8 text-center text-[13px] text-muted-foreground">
                Nenhum banco encontrado
              </div>
            ) : bancosFiltrados.map((b) => {
              const ativo = bancoSelecionado?.id === b.id;
              return (
                <button
                  key={b.id}
                  onClick={() => setBancoSelecionado(ativo ? null : b)}
                  className={`w-full flex items-center gap-3 px-3.5 py-3 text-left transition-colors ${
                    ativo
                      ? "bg-primary/8 border-l-[3px] border-primary"
                      : "hover:bg-secondary border-l-[3px] border-transparent"
                  }`}
                >
                  <BancoLogo nome={b.nome} size={36} />
                  <div className="flex-1 min-w-0">
                    <p className="text-[13.5px] font-semibold text-foreground leading-tight">{b.nome}</p>
                  </div>
                  {ativo && <CheckCircle2 className="w-5 h-5 text-primary shrink-0" strokeWidth={2.25} />}
                </button>
              );
            })}
          </div>

          {/* Detalhes da conta — aparece após selecionar banco */}
          {bancoSelecionado && (
            <div className="space-y-3 pt-1 animate-in fade-in slide-in-from-bottom-2 duration-200">
              {/* Tipo de conta */}
              <div>
                <p className="section-label mb-2">Tipo de conta</p>
                {/* flex-wrap em vez de grade fixa: cada botão cresce até caber o rótulo
                    ("Investimento" estourava a coluna de 1/5 da largura). */}
                <div className="flex flex-wrap gap-1.5">
                  {TIPOS_CONTA.map((t) => (
                    <button
                      key={t.value}
                      type="button"
                      aria-pressed={tipo === t.value}
                      onClick={() => setTipo(t.value)}
                      className={`h-9 flex-auto whitespace-nowrap px-3 rounded-xl text-[12px] font-semibold border transition-all ${
                        tipo === t.value
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-card border-border text-foreground hover:bg-secondary"
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Saldo inicial */}
              <div>
                <p className="section-label">Saldo inicial (opcional)</p>
                <div className="mt-1.5">
                  <InputMonetario value={saldoInicial} onChange={setSaldoInicial} placeholder="R$ 0,00" />
                </div>
              </div>
            </div>
          )}
        </div>

        <ModalFooter>
          <ModalClose asChild>
            <Button variant="secondary" disabled={isPending}>Cancelar</Button>
          </ModalClose>
          <Button
            disabled={!bancoSelecionado}
            loading={isPending}
            onClick={handleSubmit}
          >
            {bancoSelecionado ? `Vincular ${bancoSelecionado.nome}` : "Selecione um banco"}
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}
