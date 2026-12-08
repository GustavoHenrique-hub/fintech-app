import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import {
  Mail, Phone, CreditCard, Languages, Lock, ShieldCheck, FileText,
  LogOut, Trash2, ChevronRight, AlertTriangle, Send, MessageCircle, Eye, EyeOff,
} from "lucide-react";

import { useUsuario } from "@/hooks/use-usuario";
import { useContas } from "@/hooks/use-contas";
import { useConsentimentos, consentimentoAtivo } from "@/hooks/use-consentimentos";
import { useAuth } from "@/context/AuthContext";
import { usuarioService } from "@/services";
import { formatCPF, getInitials, maskEmail, maskCPF } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { formatarTelefone } from "@/lib/telefone";
import {
  Modal, ModalContent, ModalHeader, ModalTitle,
  ModalDescription, ModalFooter, ModalClose,
} from "@/components/ui/modal";
import { toast } from "@/hooks/use-toast";
import { SkeletonCard } from "@/components/ui/skeleton";
import { EditarContatoModal } from "@/components/finsight/EditarContatoModal";
import { AlterarSenhaModal } from "@/components/finsight/AlterarSenhaModal";
import { ContasVinculadasModal } from "@/components/finsight/ContasVinculadasModal";
import { IdiomaModal } from "@/components/finsight/IdiomaModal";
import { TelegramVinculoModal } from "@/components/finsight/TelegramVinculoModal";
import { WhatsappVinculoModal } from "@/components/finsight/WhatsappVinculoModal";
import { IDIOMAS } from "@/lib/idiomas";

const APP_VERSION = typeof __APP_VERSION__ !== "undefined" ? __APP_VERSION__ : "0.1.0";

const Row = ({
  icon: Icon, iconColor = "text-foreground", iconBg = "bg-secondary",
  label, value, trailing, danger, onClick, disabled,
}) => {
  const inner = (
    <>
      <div className={`w-8 h-8 rounded-lg ${iconBg} ${iconColor} flex items-center justify-center shrink-0`}>
        <Icon className="w-4 h-4" strokeWidth={2.25} />
      </div>
      <span className={`flex-1 text-[13px] font-semibold ${danger ? "text-destructive" : "text-foreground"}`}>
        {label}
      </span>
      {value && <span className="text-[12px] text-muted-foreground font-medium truncate max-w-[160px]">{value}</span>}
      {trailing ?? (disabled ? null : <ChevronRight className="w-4 h-4 text-muted-foreground" />)}
    </>
  );

  if (disabled) {
    return (
      <div
        aria-disabled="true"
        className="w-full flex items-center gap-3 px-3.5 py-3 cursor-default select-none"
      >
        {inner}
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-3.5 py-3 row-press text-left ${
        danger ? "text-destructive" : ""
      }`}
    >
      {inner}
    </button>
  );
};

const Toggle = ({ on, onChange, label }) => (
  <button
    type="button"
    onClick={(e) => {
      e.stopPropagation();
      onChange(!on);
    }}
    aria-pressed={on}
    aria-label={label}
    className={`w-9 h-5 rounded-full p-0.5 transition-colors ${on ? "bg-primary" : "bg-muted"}`}
  >
    <span
      className={`block w-4 h-4 rounded-full bg-card shadow-sm transition-transform ${on ? "translate-x-4" : ""}`}
    />
  </button>
);

export const ProfileScreen = () => {
  const [showCPF, setShowCPF] = useState(false);
  const [idioma, setIdioma] = useState("pt-BR");

  // Modais de edição — um por campo, controlados via estado local.
  const [campoContatoAberto, setCampoContatoAberto] = useState(null); // "email" | "telefone" | null
  const [senhaModalAberto, setSenhaModalAberto] = useState(false);
  const [contasModalAberto, setContasModalAberto] = useState(false);
  const [idiomaModalAberto, setIdiomaModalAberto] = useState(false);
  const [telegramModalAberto, setTelegramModalAberto] = useState(false);
  const [whatsappModalAberto, setWhatsappModalAberto] = useState(false);

  // Modal de exclusão definitiva da conta.
  const [excluirModalAberto, setExcluirModalAberto] = useState(false);
  const [senhaExclusao, setSenhaExclusao] = useState("");
  const [mostrarSenhaExclusao, setMostrarSenhaExclusao] = useState(false);
  const [erroExclusao, setErroExclusao] = useState("");
  const [deletando, setDeletando] = useState(false);

  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { logout, clearSession } = useAuth();
  const { data: usuario, isLoading: loadingUsuario } = useUsuario();
  const { data: contas = [], isLoading: loadingContas } = useContas();
  const { data: consentimentos, isLoading: loadingConsentimentos } = useConsentimentos(usuario?.id);
  const whatsappAtivo = consentimentoAtivo(consentimentos, "bot_whatsapp");

  const isLoading = loadingUsuario || loadingContas;

  const iniciais = getInitials(usuario?.nome ?? "");
  const contasAtivas = contas.filter((c) => c.ativa).length;
  const idiomaLabel = IDIOMAS.find((i) => i.value === idioma)?.label ?? "Português (Brasil)";

  const handleExcluirModalChange = (open) => {
    if (!open && deletando) return;
    setExcluirModalAberto(open);
    if (!open) {
      setSenhaExclusao("");
      setMostrarSenhaExclusao(false);
      setErroExclusao("");
    }
  };

  const handleDelete = async (e) => {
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
      const status = err?.response?.status;
      if (status === 401) {
        setErroExclusao("Senha atual incorreta. Verifique e tente novamente.");
      } else {
        setErroExclusao(
          err?.response?.data?.message ??
            err?.response?.data?.error ??
            "Não foi possível excluir a conta. Tente novamente.",
        );
      }
    } finally {
      setDeletando(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-5 lg:px-8 pt-4 lg:pt-8 pb-6 lg:pb-10 no-scrollbar">
        <div className="max-w-5xl mx-auto w-full space-y-5">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-5 lg:px-8 pt-4 lg:pt-8 pb-6 lg:pb-10 no-scrollbar">
      <div className="max-w-5xl mx-auto w-full space-y-5 lg:space-y-7">
        <div>
          <h1 className="text-[22px] lg:text-[28px] font-extrabold tracking-tight text-foreground leading-tight">
            Perfil
          </h1>
          <p className="text-[12px] lg:text-[13px] text-muted-foreground mt-0.5">Conta e preferências</p>
        </div>

        <section className="card-soft p-4 flex items-center gap-3">
          <div className="w-14 h-14 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center text-[18px] font-extrabold text-primary-foreground shadow-md shadow-primary/30 shrink-0">
            {iniciais}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[15px] font-extrabold text-foreground leading-tight truncate">
              {usuario?.nome ?? "—"}
            </p>
            <p className="text-[11.5px] text-muted-foreground mt-0.5 truncate">
              {maskEmail(usuario?.email ?? "")}
            </p>
          </div>
        </section>

        <div className="grid lg:grid-cols-2 gap-5 lg:gap-6">
          <section>
            <p className="section-label mb-1.5">Conta</p>
            <div className="card-soft divide-y divide-border">
              <Row
                icon={Mail}
                iconBg="bg-surface-purple"
                iconColor="text-primary"
                label="E-mail"
                value={maskEmail(usuario?.email ?? "")}
                onClick={() => setCampoContatoAberto("email")}
              />
              <Row
                icon={Phone}
                iconBg="bg-surface-green"
                iconColor="text-success"
                label="Telefone"
                value={formatarTelefone(usuario?.telefone) || "—"}
                onClick={() => setCampoContatoAberto("telefone")}
              />
              <Row
                icon={CreditCard}
                iconBg="bg-surface-yellow"
                iconColor="text-foreground"
                label="CPF"
                value={showCPF ? formatCPF(usuario?.cpf ?? "") : maskCPF(usuario?.cpf ?? "")}
                disabled
                trailing={
                  <div className="flex items-center gap-2">
                    <Lock className="w-3 h-3 text-muted-foreground" strokeWidth={2.25} aria-hidden="true" />
                    <Toggle on={showCPF} onChange={setShowCPF} label="Mostrar CPF completo" />
                  </div>
                }
              />
              <Row
                icon={CreditCard}
                iconBg="bg-surface-purple"
                iconColor="text-primary"
                label="Contas vinculadas"
                value={`${contasAtivas} ${contasAtivas === 1 ? "ativa" : "ativas"}`}
                onClick={() => setContasModalAberto(true)}
              />
            </div>
            <p className="text-[10.5px] text-muted-foreground mt-1.5 px-1">
              CPF é dado sensível: alteração só via ofício, diretamente no banco de dados.
            </p>
          </section>

          <section>
            <p className="section-label mb-1.5">Preferências</p>
            <div className="card-soft divide-y divide-border">
              <Row
                icon={Languages}
                iconBg="bg-surface-yellow"
                iconColor="text-foreground"
                label="Idioma"
                value={idiomaLabel}
                onClick={() => setIdiomaModalAberto(true)}
              />
            </div>
          </section>
        </div>

        <section>
          <p className="section-label mb-1.5">Integrações</p>
          <div className="card-soft divide-y divide-border">
            <Row
              icon={Send}
              iconBg="bg-surface-purple"
              iconColor="text-primary"
              label="Telegram"
              value={usuario?.telegramChatId ? "Vinculado" : "Não vinculado"}
              onClick={() => setTelegramModalAberto(true)}
            />
            <Row
              icon={MessageCircle}
              iconBg="bg-surface-green"
              iconColor="text-success"
              label="WhatsApp"
              value={loadingConsentimentos ? "…" : whatsappAtivo ? "Ativo" : "Inativo"}
              onClick={() => setWhatsappModalAberto(true)}
            />
          </div>
        </section>

        <section>
          <p className="section-label mb-1.5">Segurança</p>
          <div className="card-soft divide-y divide-border">
            <Row icon={Lock} iconBg="bg-secondary" label="Alterar senha" onClick={() => setSenhaModalAberto(true)} />
          </div>
        </section>

        <section>
          <p className="section-label mb-1.5">Legal e privacidade</p>
          <div className="card-soft divide-y divide-border">
            <Row
              icon={ShieldCheck}
              iconBg="bg-surface-purple"
              iconColor="text-primary"
              label="Política de Privacidade"
              onClick={() => navigate("/privacidade")}
            />
            <Row
              icon={FileText}
              iconBg="bg-secondary"
              label="Termos de Uso"
              onClick={() => navigate("/termos")}
            />
          </div>
        </section>

        <section>
          <p className="section-label mb-1.5">Conta</p>
          <div className="card-soft divide-y divide-border">
            <Row icon={LogOut} iconBg="bg-secondary" label="Sair" onClick={logout} />
            <Row
              icon={Trash2}
              iconBg="bg-surface-pink"
              iconColor="text-destructive"
              label="Excluir conta"
              danger
              onClick={() => setExcluirModalAberto(true)}
            />
          </div>
          <p className="text-[10.5px] text-muted-foreground mt-2 px-1">
            FinSight v{APP_VERSION} · Usuário {usuario?.usercode ?? usuario?.usuarioCode ?? "—"}
          </p>
        </section>
      </div>

      <Modal open={excluirModalAberto} onOpenChange={handleExcluirModalChange}>
        <ModalContent>
          <ModalHeader>
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-full bg-surface-pink text-destructive flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" strokeWidth={2.5} />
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
                  className={`w-full h-11 px-3.5 pr-11 rounded-xl bg-card border text-[14px] outline-none placeholder:text-muted-foreground/55 transition-all focus:ring-2 focus:ring-primary/25 ${
                    erroExclusao
                      ? "border-destructive/50 focus:border-destructive/40"
                      : "border-border focus:border-primary/40"
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setMostrarSenhaExclusao((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  aria-label={mostrarSenhaExclusao ? "Ocultar senha" : "Mostrar senha"}
                >
                  {mostrarSenhaExclusao ? (
                    <EyeOff className="w-4 h-4" strokeWidth={2} />
                  ) : (
                    <Eye className="w-4 h-4" strokeWidth={2} />
                  )}
                </button>
              </div>
              {erroExclusao && (
                <p className="text-[11.5px] text-destructive mt-1.5 font-medium" role="alert">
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
        usuarioId={usuario?.id}
        valorAtual={campoContatoAberto === "telefone" ? usuario?.telefone : usuario?.email}
      />
      <AlterarSenhaModal
        open={senhaModalAberto}
        onOpenChange={setSenhaModalAberto}
        usuarioId={usuario?.id}
      />
      <ContasVinculadasModal
        open={contasModalAberto}
        onOpenChange={setContasModalAberto}
      />
      <TelegramVinculoModal
        open={telegramModalAberto}
        onOpenChange={setTelegramModalAberto}
        usuarioId={usuario?.id}
        telegramChatId={usuario?.telegramChatId}
      />
      <WhatsappVinculoModal
        open={whatsappModalAberto}
        onOpenChange={setWhatsappModalAberto}
        usuarioId={usuario?.id}
        telefone={usuario?.telefone}
        ativo={whatsappAtivo}
        onEditarTelefone={() => {
          setWhatsappModalAberto(false);
          setCampoContatoAberto("telefone");
        }}
      />
      <IdiomaModal
        open={idiomaModalAberto}
        onOpenChange={setIdiomaModalAberto}
        value={idioma}
        onChange={setIdioma}
      />
    </div>
  );
};
