// Perfil: dados da conta, integrações (Telegram/WhatsApp), segurança e saída.
//
// Itens sem backend (notificações push, 2FA, exclusão de conta) aparecem como
// "Em breve" em vez de interruptores que não faziam nada — antes a exclusão
// mostrava um aviso de e-mail que nunca era enviado.
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import type { LucideIcon } from "lucide-react";
import {
  AlertTriangle, Bell, ChevronRight, Eye, EyeOff, FileText, Languages, Lock, LogOut, Mail,
  MessageCircle, Phone, Send, ShieldCheck, Trash2, Wallet,
} from "lucide-react";
import type { AxiosError } from "axios";

import { useUsuario } from "@/hooks/use-usuario";
import { useContas } from "@/hooks/use-contas";
import { useConsentimentos, consentimentoAtivo } from "@/hooks/use-consentimentos";
import { useAuth } from "@/context/AuthContext";
import { usuarioService } from "@/services";
import { formatBRL, getInitials, maskEmail } from "@/lib/format";
import { formatarTelefone } from "@/lib/telefone";
import { IDIOMAS } from "@/lib/idiomas";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Modal, ModalContent, ModalHeader, ModalTitle,
  ModalDescription, ModalFooter, ModalClose,
} from "@/components/ui/modal";
import { SkeletonCard } from "@/components/ui/skeleton";
import { toast } from "@/hooks/use-toast";
import { EditarContatoModal } from "@/components/finsight/EditarContatoModal";
import { AlterarSenhaModal } from "@/components/finsight/AlterarSenhaModal";
import { ContasVinculadasModal } from "@/components/finsight/ContasVinculadasModal";
import { IdiomaModal } from "@/components/finsight/IdiomaModal";
import { TelegramVinculoModal } from "@/components/finsight/TelegramVinculoModal";
import { WhatsappVinculoModal } from "@/components/finsight/WhatsappVinculoModal";

const APP_VERSION = typeof __APP_VERSION__ !== "undefined" ? __APP_VERSION__ : "0.1.0";

type CampoContato = "email" | "telefone";

interface LinhaProps {
  icon: LucideIcon;
  /** Classes de fundo + cor do ícone. */
  tom?: string;
  label: string;
  value?: ReactNode;
  /** Conteúdo à direita no lugar da seta. */
  trailing?: ReactNode;
  danger?: boolean;
  onClick?: () => void;
  /** Linha informativa, sem ação. */
  estatica?: boolean;
  emBreve?: boolean;
}

function Linha({ icon: Icon, tom = "bg-secondary text-foreground", label, value, trailing, danger, onClick, estatica, emBreve }: LinhaProps) {
  const conteudo = (
    <>
      <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-xl", tom)}>
        <Icon className="h-[18px] w-[18px]" strokeWidth={2.25} aria-hidden="true" />
      </span>
      <span className={cn("flex-1 text-[14px] font-semibold", danger ? "text-destructive" : "text-foreground")}>
        {label}
      </span>
      {value != null && (
        <span className="max-w-[45%] truncate text-right text-[13px] font-medium text-muted-foreground">{value}</span>
      )}
      {emBreve && (
        <span className="rounded-full bg-secondary px-2 py-0.5 text-[12px] font-semibold text-muted-foreground">Em breve</span>
      )}
      {trailing ?? (estatica || emBreve ? null : <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />)}
    </>
  );

  const classe = "flex min-h-[56px] w-full items-center gap-3 px-4 py-2.5 text-left";

  if (estatica || emBreve) {
    return <div className={cn(classe, emBreve && "select-none")} aria-disabled={emBreve || undefined}>{conteudo}</div>;
  }
  return (
    <button type="button" onClick={onClick} className={cn(classe, "row-press")}>
      {conteudo}
    </button>
  );
}

function Grupo({ titulo, nota, children, id }: { titulo: string; nota?: ReactNode; children: ReactNode; id?: string }) {
  return (
    <section id={id} aria-label={titulo} className="scroll-mt-4">
      <h2 className="section-label mb-2 px-1">{titulo}</h2>
      <div className="card-soft divide-y divide-border overflow-hidden">{children}</div>
      {nota && <p className="mt-2 px-1 text-[12px] leading-snug text-muted-foreground">{nota}</p>}
    </section>
  );
}

interface ProfileScreenProps {
  /** Rola até "Integrações" ao abrir (vem do "+" → Enviar pelo Telegram ou WhatsApp). */
  focarIntegracoes?: boolean;
}

export const ProfileScreen = ({ focarIntegracoes = false }: ProfileScreenProps) => {
  const [idioma, setIdioma] = useState("pt-BR");

  // Modais de edição — um por campo, controlados via estado local.
  const [campoContatoAberto, setCampoContatoAberto] = useState<CampoContato | null>(null);
  const [senhaModalAberto, setSenhaModalAberto] = useState(false);
  const [contasModalAberto, setContasModalAberto] = useState(false);
  const [idiomaModalAberto, setIdiomaModalAberto] = useState(false);
  const [telegramModalAberto, setTelegramModalAberto] = useState(false);
  const [whatsappModalAberto, setWhatsappModalAberto] = useState(false);

  // Modal de exclusão definitiva da conta (LGPD).
  const [excluirModalAberto, setExcluirModalAberto] = useState(false);
  const [senhaExclusao, setSenhaExclusao] = useState("");
  const [mostrarSenhaExclusao, setMostrarSenhaExclusao] = useState(false);
  const [erroExclusao, setErroExclusao] = useState("");
  const [deletando, setDeletando] = useState(false);

  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { logout, clearSession } = useAuth();
  const { data: usuario, isLoading: loadingUsuario } = useUsuario();

  const handleExcluirModalChange = (open: boolean) => {
    if (!open && deletando) return;
    setExcluirModalAberto(open);
    if (!open) {
      setSenhaExclusao("");
      setMostrarSenhaExclusao(false);
      setErroExclusao("");
    }
  };

  const handleDelete = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!senhaExclusao.trim()) {
      setErroExclusao("Informe sua senha atual para confirmar a exclusão.");
      return;
    }

    setErroExclusao("");
    setDeletando(true);
    try {
      await usuarioService.excluirConta(senhaExclusao);
      setExcluirModalAberto(false);
      setSenhaExclusao("");
      setMostrarSenhaExclusao(false);
      clearSession();
      queryClient.clear();
      toast.success({
        title: "Conta excluída",
        description: "Sua conta foi excluída e seus dados pessoais foram anonimizados.",
      });
      navigate("/login", { replace: true });
    } catch (err) {
      const axiosErr = err as AxiosError<{ message?: string; error?: string }>;
      const status = axiosErr?.response?.status;
      if (status === 401) {
        setErroExclusao("Senha atual incorreta. Verifique e tente novamente.");
      } else {
        setErroExclusao(
          axiosErr?.response?.data?.message ??
            axiosErr?.response?.data?.error ??
            "Não foi possível excluir a conta. Tente novamente.",
        );
      }
    } finally {
      setDeletando(false);
    }
  };

  // Quem chega pela opção "Enviar pelo Telegram ou WhatsApp" do "+" cai direto
  // nas integrações, em vez de ter que procurá-las no meio do Perfil.
  useEffect(() => {
    if (!focarIntegracoes || !usuario) return;
    document.getElementById("perfil-integracoes")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [focarIntegracoes, usuario]);
  const { data: contas = [], isLoading: loadingContas } = useContas();
  const { data: consentimentos, isLoading: loadingConsentimentos } = useConsentimentos(usuario?.id);
  const whatsappAtivo = consentimentoAtivo(consentimentos, "bot_whatsapp");

  const listaAtivas = contas.filter((c) => c.ativa);
  const contasAtivas = listaAtivas.length;
  const idiomaLabel = IDIOMAS.find((i) => i.value === idioma)?.label ?? "Português (Brasil)";

  if (loadingUsuario || loadingContas || !usuario) {
    return (
      <div className="screen-scroll">
        <div className="mx-auto w-full max-w-5xl space-y-5">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      </div>
    );
  }

  return (
    <div className="screen-scroll">
      <div className="mx-auto w-full max-w-6xl space-y-6">
        <h1 className="text-[24px] font-extrabold leading-tight tracking-tight text-foreground lg:text-[28px]">Perfil</h1>

        {/* Celular: identidade em cima e grupos empilhados.
            Web: identidade e contas numa coluna fixa à esquerda, ajustes à direita. */}
        <div className="space-y-6 lg:grid lg:grid-cols-[300px_minmax(0,1fr)] lg:items-start lg:gap-6 lg:space-y-0">
          <aside className="space-y-5 lg:sticky lg:top-0" aria-label="Sua conta">
            {/* Cartão de identidade */}
            <section className="card-soft flex items-center gap-4 p-4 lg:flex-col lg:items-center lg:gap-3 lg:p-6 lg:text-center">
              <span
                aria-hidden="true"
                className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-primary text-[20px] font-extrabold text-primary-foreground lg:h-20 lg:w-20 lg:text-[26px]"
              >
                {getInitials(usuario.nome)}
              </span>
              <div className="min-w-0 flex-1 lg:w-full">
                <p className="truncate text-[17px] font-extrabold leading-tight text-foreground lg:text-[19px]">{usuario.nome}</p>
                <p className="mt-0.5 truncate text-[13px] text-muted-foreground">{maskEmail(usuario.email)}</p>
                <div className="mt-2 flex flex-wrap items-center gap-1.5 lg:justify-center">
                  <span className="rounded-full bg-surface-purple px-2.5 py-0.5 text-[12px] font-semibold text-primary">
                    {contasAtivas} {contasAtivas === 1 ? "conta ativa" : "contas ativas"}
                  </span>
                  <span className="hidden rounded-full bg-secondary px-2.5 py-0.5 text-[12px] font-semibold text-foreground lg:inline">
                    Usuário {usuario.usercode}
                  </span>
                </div>
              </div>
            </section>

            {/* Contas vinculadas — só no desktop; no celular estão em "Dados pessoais". */}
            {listaAtivas.length > 0 && (
              <section className="card-soft hidden overflow-hidden lg:block" aria-labelledby="contas-perfil">
                <div className="flex items-center justify-between gap-3 px-5 pb-2 pt-4">
                  <h2 id="contas-perfil" className="section-label">Contas</h2>
                  <button
                    type="button"
                    onClick={() => setContasModalAberto(true)}
                    className="rounded-lg px-2 py-1 text-[13px] font-semibold text-primary hover:bg-surface-purple"
                  >
                    Gerenciar
                  </button>
                </div>
                <ul className="divide-y divide-border">
                  {listaAtivas.map((c) => (
                    <li key={c.id} className="flex items-center gap-3 px-5 py-3">
                      <span
                        className="h-8 w-1.5 shrink-0 rounded-full"
                        style={{ backgroundColor: c.corHex ?? "#64748B" }}
                        aria-hidden="true"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[14px] font-semibold text-foreground">
                          {c.nome ?? c.banco}
                          {c.padrao && <span className="ml-1.5 text-[12px] font-medium text-muted-foreground">· padrão</span>}
                        </p>
                        <p className="text-[12px] capitalize text-muted-foreground">{c.tipo === "poupanca" ? "poupança" : c.tipo}</p>
                      </div>
                      <span className="money text-[13px] font-semibold text-foreground">{formatBRL(c.saldoAtual)}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </aside>

          <div className="grid gap-6 xl:grid-cols-2">
            <Grupo titulo="Dados pessoais">
              <Linha icon={Mail} tom="bg-surface-purple text-primary" label="E-mail"
                value={maskEmail(usuario.email)} onClick={() => setCampoContatoAberto("email")} />
              <Linha icon={Phone} tom="bg-surface-green text-success" label="Telefone"
                value={formatarTelefone(usuario.telefone) || "Adicionar"} onClick={() => setCampoContatoAberto("telefone")} />
              <Linha icon={Wallet} tom="bg-surface-purple text-primary" label="Contas vinculadas"
                value={`${contasAtivas} ${contasAtivas === 1 ? "ativa" : "ativas"}`} onClick={() => setContasModalAberto(true)} />
            </Grupo>

            <div className="space-y-6">
              <Grupo titulo="Integrações" id="perfil-integracoes">
                <Linha icon={Send} tom="bg-surface-purple text-primary" label="Telegram"
                  value={usuario.telegramChatId ? "Vinculado" : "Não vinculado"} onClick={() => setTelegramModalAberto(true)} />
                <Linha icon={MessageCircle} tom="bg-surface-green text-success" label="WhatsApp"
                  value={loadingConsentimentos ? "…" : whatsappAtivo ? "Ativo" : "Inativo"} onClick={() => setWhatsappModalAberto(true)} />
              </Grupo>

              <Grupo titulo="Preferências">
                <Linha icon={Languages} tom="bg-surface-yellow text-foreground" label="Idioma"
                  value={idiomaLabel} onClick={() => setIdiomaModalAberto(true)} />
                <Linha icon={Bell} tom="bg-surface-pink text-destructive" label="Notificações no celular" emBreve />
              </Grupo>
            </div>

            <Grupo titulo="Segurança">
              <Linha icon={Lock} label="Alterar senha" onClick={() => setSenhaModalAberto(true)} />
              <Linha icon={ShieldCheck} tom="bg-surface-green text-success" label="Verificação em duas etapas" emBreve />
            </Grupo>

            <Grupo titulo="Legal e privacidade">
              <Linha icon={ShieldCheck} tom="bg-surface-purple text-primary" label="Política de Privacidade" onClick={() => navigate("/privacidade")} />
              <Linha icon={FileText} label="Termos de Uso" onClick={() => navigate("/termos")} />
            </Grupo>

            <Grupo titulo="Sessão" nota={<span>FinSight v{APP_VERSION} · Usuário <span className="font-semibold">{usuario.usercode}</span></span>}>
              <Linha icon={LogOut} label="Sair" onClick={logout} />
              <Linha icon={Trash2} tom="bg-surface-pink text-destructive" label="Excluir conta" danger onClick={() => setExcluirModalAberto(true)} />
            </Grupo>
          </div>
        </div>
      </div>

      <Modal open={excluirModalAberto} onOpenChange={handleExcluirModalChange}>
        <ModalContent>
          <ModalHeader>
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface-pink text-destructive">
                <AlertTriangle className="h-5 w-5" strokeWidth={2.5} />
              </div>
              <div>
                <ModalTitle>Excluir conta permanentemente?</ModalTitle>
                <ModalDescription>
                  Esta ação é irreversível. Sua conta será desativada imediatamente, todas as
                  sessões serão encerradas e seus dados pessoais serão anonimizados.
                </ModalDescription>
              </div>
            </div>
          </ModalHeader>

          <form onSubmit={handleDelete} noValidate className="space-y-4">
            <div>
              <label className="section-label" htmlFor="excluir-senha-atual">
                Confirme sua senha atual
              </label>
              <div className="relative mt-1.5">
                <input
                  id="excluir-senha-atual"
                  type={mostrarSenhaExclusao ? "text" : "password"}
                  value={senhaExclusao}
                  onChange={(e) => {
                    setSenhaExclusao(e.target.value);
                    if (erroExclusao) setErroExclusao("");
                  }}
                  autoComplete="current-password"
                  placeholder="••••••••"
                  disabled={deletando}
                  className={cn(
                    "h-11 w-full rounded-xl border bg-card px-3.5 pr-11 text-[14px] outline-none transition-all placeholder:text-muted-foreground/55 focus:ring-2 focus:ring-primary/25",
                    erroExclusao
                      ? "border-destructive/50 focus:border-destructive/40"
                      : "border-border focus:border-primary/40",
                  )}
                />
                <button
                  type="button"
                  onClick={() => setMostrarSenhaExclusao((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
                  aria-label={mostrarSenhaExclusao ? "Ocultar senha" : "Mostrar senha"}
                >
                  {mostrarSenhaExclusao ? (
                    <EyeOff className="h-4 w-4" strokeWidth={2} />
                  ) : (
                    <Eye className="h-4 w-4" strokeWidth={2} />
                  )}
                </button>
              </div>
              {erroExclusao && (
                <p className="mt-1.5 text-[11.5px] font-medium text-destructive" role="alert">
                  {erroExclusao}
                </p>
              )}
            </div>

            <ModalFooter>
              <ModalClose asChild>
                <Button type="button" variant="secondary" disabled={deletando}>
                  Cancelar
                </Button>
              </ModalClose>
              <Button
                type="submit"
                variant="danger"
                leftIcon={Trash2}
                loading={deletando}
              >
                Confirmar exclusão
              </Button>
            </ModalFooter>
          </form>
        </ModalContent>
      </Modal>

      <EditarContatoModal
        open={!!campoContatoAberto}
        onOpenChange={(v) => setCampoContatoAberto(v ? campoContatoAberto : null)}
        campo={campoContatoAberto ?? "email"}
        usuarioId={usuario.id}
        valorAtual={campoContatoAberto === "telefone" ? usuario.telefone : usuario.email}
      />
      <AlterarSenhaModal open={senhaModalAberto} onOpenChange={setSenhaModalAberto} usuarioId={usuario.id} />
      <ContasVinculadasModal open={contasModalAberto} onOpenChange={setContasModalAberto} />
      <TelegramVinculoModal
        open={telegramModalAberto}
        onOpenChange={setTelegramModalAberto}
        usuarioId={usuario.id}
        telegramChatId={usuario.telegramChatId}
      />
      <WhatsappVinculoModal
        open={whatsappModalAberto}
        onOpenChange={setWhatsappModalAberto}
        usuarioId={usuario.id}
        telefone={usuario.telefone}
        ativo={whatsappAtivo}
        onEditarTelefone={() => {
          setWhatsappModalAberto(false);
          setCampoContatoAberto("telefone");
        }}
      />
      <IdiomaModal open={idiomaModalAberto} onOpenChange={setIdiomaModalAberto} value={idioma} onChange={setIdioma} />
    </div>
  );
};
