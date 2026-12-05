// Perfil: dados da conta, integrações (Telegram/WhatsApp), segurança e saída.
//
// Itens sem backend (notificações push, 2FA, exclusão de conta) aparecem como
// "Em breve" em vez de interruptores que não faziam nada — antes a exclusão
// mostrava um aviso de e-mail que nunca era enviado.
import { useState, type ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import {
  Bell, ChevronRight, CreditCard, Eye, EyeOff, Languages, Lock, LogOut, Mail,
  MessageCircle, Phone, Send, ShieldCheck, Trash2, Wallet,
} from "lucide-react";

import { useUsuario } from "@/hooks/use-usuario";
import { useContas } from "@/hooks/use-contas";
import { useConsentimentos, consentimentoAtivo } from "@/hooks/use-consentimentos";
import { useAuth } from "@/context/AuthContext";
import { formatBRL, formatCPF, getInitials, maskCPF, maskEmail } from "@/lib/format";
import { formatarTelefone } from "@/lib/telefone";
import { IDIOMAS } from "@/lib/idiomas";
import { cn } from "@/lib/utils";
import { SkeletonCard } from "@/components/ui/skeleton";
import { EditarContatoModal } from "@/components/finsight/EditarContatoModal";
import { AlterarSenhaModal } from "@/components/finsight/AlterarSenhaModal";
import { ContasVinculadasModal } from "@/components/finsight/ContasVinculadasModal";
import { IdiomaModal } from "@/components/finsight/IdiomaModal";
import { TelegramVinculoModal } from "@/components/finsight/TelegramVinculoModal";
import { WhatsappVinculoModal } from "@/components/finsight/WhatsappVinculoModal";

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

function Grupo({ titulo, nota, children }: { titulo: string; nota?: ReactNode; children: ReactNode }) {
  return (
    <section aria-label={titulo}>
      <h2 className="section-label mb-2 px-1">{titulo}</h2>
      <div className="card-soft divide-y divide-border overflow-hidden">{children}</div>
      {nota && <p className="mt-2 px-1 text-[12px] leading-snug text-muted-foreground">{nota}</p>}
    </section>
  );
}

export const ProfileScreen = () => {
  const [mostrarCPF, setMostrarCPF] = useState(false);
  const [idioma, setIdioma] = useState("pt-BR");

  // Modais de edição — um por campo, controlados via estado local.
  const [campoContatoAberto, setCampoContatoAberto] = useState<CampoContato | null>(null);
  const [senhaModalAberto, setSenhaModalAberto] = useState(false);
  const [contasModalAberto, setContasModalAberto] = useState(false);
  const [idiomaModalAberto, setIdiomaModalAberto] = useState(false);
  const [telegramModalAberto, setTelegramModalAberto] = useState(false);
  const [whatsappModalAberto, setWhatsappModalAberto] = useState(false);

  const { logout } = useAuth();
  const { data: usuario, isLoading: loadingUsuario } = useUsuario();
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
            <Grupo titulo="Dados pessoais" nota="O CPF é dado sensível e não pode ser alterado pelo app.">
              <Linha icon={Mail} tom="bg-surface-purple text-primary" label="E-mail"
                value={maskEmail(usuario.email)} onClick={() => setCampoContatoAberto("email")} />
              <Linha icon={Phone} tom="bg-surface-green text-success" label="Telefone"
                value={formatarTelefone(usuario.telefone) || "Adicionar"} onClick={() => setCampoContatoAberto("telefone")} />
              <Linha
                icon={CreditCard}
                tom="bg-surface-yellow text-foreground"
                label="CPF"
                estatica
                value={<span className="money">{mostrarCPF ? formatCPF(usuario.cpf) : maskCPF(usuario.cpf)}</span>}
                trailing={
                  <button
                    type="button"
                    onClick={() => setMostrarCPF((v) => !v)}
                    aria-pressed={mostrarCPF}
                    aria-label={mostrarCPF ? "Ocultar CPF" : "Mostrar CPF completo"}
                    className="-mr-2 flex h-10 w-10 items-center justify-center rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground"
                  >
                    {mostrarCPF ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
                  </button>
                }
              />
              <Linha icon={Wallet} tom="bg-surface-purple text-primary" label="Contas vinculadas"
                value={`${contasAtivas} ${contasAtivas === 1 ? "ativa" : "ativas"}`} onClick={() => setContasModalAberto(true)} />
            </Grupo>

            <div className="space-y-6">
              <Grupo titulo="Integrações">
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

            <Grupo titulo="Sessão" nota={<span className="lg:hidden">Usuário <span className="font-semibold">{usuario.usercode}</span></span>}>
              <Linha icon={LogOut} label="Sair" onClick={logout} />
              <Linha icon={Trash2} tom="bg-surface-pink text-destructive" label="Excluir conta" danger emBreve />
            </Grupo>
          </div>
        </div>
      </div>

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
