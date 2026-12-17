// Recuperar senha: e-mail → código de 6 dígitos → nova senha → sucesso.
//
// ATENÇÃO: o backend ainda não tem endpoint de recuperação (só /auth/login,
// /auth/logout e PATCH /usuarios/{id}/senha, que exige a senha atual). Por isso
// a tela avisa que é uma demonstração em vez de dizer "senha redefinida" sem ter
// feito nada. Com Firebase Auth isto vira uma chamada só:
// sendPasswordResetEmail(auth, email) — ver docs/FIREBASE.md.
import { useRef, useState, type ClipboardEvent, type FormEvent, type KeyboardEvent } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, CheckCircle2, Info, RotateCcw } from "lucide-react";

import { AuthLayout } from "@/components/auth/AuthLayout";
import { CampoSenha, CampoTexto, TituloAuth } from "@/components/auth/campos";
import { Button, buttonVariants } from "@/components/ui/button";
import { PasswordStrengthMeter, type NivelSenha } from "@/components/ui/password-strength-meter";
import { cn } from "@/lib/utils";

type Passo = 1 | 2 | 3 | 4;
const DIGITOS = 6;

// ── Código — 6 caixas numéricas com navegação automática ────────────────
function CodigoInput({ value, onChange, invalido }: { value: string[]; onChange: (v: string[]) => void; invalido?: boolean }) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const focar = (i: number) => refs.current[i]?.focus();

  const handleChange = (i: number, bruto: string) => {
    const digito = bruto.replace(/\D/g, "").slice(-1);
    const proximo = [...value];
    proximo[i] = digito;
    onChange(proximo);
    if (digito && i < DIGITOS - 1) focar(i + 1);
  };

  const handleKeyDown = (i: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !value[i] && i > 0) focar(i - 1);
    if (e.key === "ArrowLeft" && i > 0) focar(i - 1);
    if (e.key === "ArrowRight" && i < DIGITOS - 1) focar(i + 1);
  };

  const handlePaste = (e: ClipboardEvent<HTMLDivElement>) => {
    e.preventDefault();
    const digitos = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, DIGITOS).split("");
    const proximo = Array<string>(DIGITOS).fill("");
    digitos.forEach((d, i) => { proximo[i] = d; });
    onChange(proximo);
    focar(Math.min(digitos.length, DIGITOS - 1));
  };

  return (
    <div className="grid grid-cols-6 gap-2" onPaste={handlePaste} role="group" aria-label="Código de verificação">
      {value.map((d, i) => (
        <input
          key={i}
          ref={(el) => { refs.current[i] = el; }}
          type="text"
          inputMode="numeric"
          autoComplete={i === 0 ? "one-time-code" : "off"}
          maxLength={1}
          value={d}
          aria-label={`Dígito ${i + 1}`}
          onChange={(e) => handleChange(i, e.target.value)}
          onKeyDown={(e) => handleKeyDown(i, e)}
          className={cn(
            "h-14 w-full rounded-xl border-2 bg-card text-center text-[22px] font-extrabold text-foreground outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/25",
            invalido && !d ? "border-destructive" : d ? "border-primary/50" : "border-input",
          )}
        />
      ))}
    </div>
  );
}

function AvisoDemo() {
  return (
    <div className="mb-5 flex gap-2.5 rounded-xl bg-surface-yellow px-4 py-3 text-[13px] leading-snug text-foreground">
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-warning-foreground" strokeWidth={2.5} aria-hidden="true" />
      <p>
        <span className="font-semibold">Demonstração.</span> O envio do código por e-mail ainda não está ligado ao servidor;
        nenhuma senha é alterada aqui.
      </p>
    </div>
  );
}

function Voltar({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="-ml-2 mb-4 flex h-10 items-center gap-1.5 rounded-lg px-2 text-[14px] font-semibold text-muted-foreground transition-colors hover:text-foreground"
    >
      <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Voltar
    </button>
  );
}

export default function EsquecerSenhaPage() {
  const [passo, setPasso] = useState<Passo>(1);

  const [email, setEmail] = useState("");
  const [codigo, setCodigo] = useState<string[]>(() => Array<string>(DIGITOS).fill(""));
  const [novaSenha, setNovaSenha] = useState("");
  const [confirmar, setConfirmar] = useState("");
  const [nivelSenha, setNivelSenha] = useState<NivelSenha>("weak");
  const [touched, setTouched] = useState(false);
  const [reenviando, setReenviando] = useState(false);

  const emailOk = email.trim().includes("@");
  const codigoCompleto = codigo.every(Boolean);
  const passo3Ok = nivelSenha !== "weak" && novaSenha === confirmar && novaSenha.length >= 8;

  const ir = (p: Passo) => { setTouched(false); setPasso(p); };

  const enviarEmail = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setTouched(true);
    if (emailOk) ir(2);
  };

  const confirmarCodigo = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setTouched(true);
    if (codigoCompleto) ir(3);
  };

  const salvarSenha = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setTouched(true);
    if (passo3Ok) ir(4);
  };

  const reenviar = () => {
    setReenviando(true);
    setTimeout(() => setReenviando(false), 2000);
  };

  return (
    <AuthLayout>
      {passo === 1 && (
        <>
          <Link
            to="/login"
            className="-ml-2 mb-4 inline-flex h-10 items-center gap-1.5 rounded-lg px-2 text-[14px] font-semibold text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Voltar ao login
          </Link>
          <TituloAuth titulo="Esqueceu a senha?" subtitulo="Informe o e-mail da sua conta e enviaremos um código de verificação." />
          <AvisoDemo />
          <form onSubmit={enviarEmail} noValidate className="space-y-4">
            <CampoTexto
              id="rec-email" label="E-mail" type="email" inputMode="email" autoComplete="email" autoCapitalize="none"
              placeholder="voce@email.com" value={email} onChange={(e) => setEmail(e.target.value)}
              erro={touched && !emailOk && "Informe um e-mail válido"}
            />
            <Button type="submit" className="!mt-6 w-full" size="lg">Enviar código</Button>
          </form>
        </>
      )}

      {passo === 2 && (
        <>
          <Voltar onClick={() => ir(1)} />
          <TituloAuth
            titulo="Confira seu e-mail"
            subtitulo={<>Digite o código de 6 dígitos enviado para <span className="font-semibold text-foreground">{email}</span>.</>}
          />
          <form onSubmit={confirmarCodigo} noValidate>
            <CodigoInput value={codigo} onChange={setCodigo} invalido={touched && !codigoCompleto} />
            {touched && !codigoCompleto && (
              <p role="alert" className="mt-2 text-[13px] font-medium text-destructive">Preencha os 6 dígitos do código</p>
            )}
            <Button type="submit" className="mt-6 w-full" size="lg">Confirmar código</Button>
          </form>
          <button
            type="button"
            onClick={reenviar}
            disabled={reenviando}
            className="mt-2 flex h-11 w-full items-center justify-center gap-1.5 text-[14px] font-semibold text-muted-foreground transition-colors hover:text-primary disabled:opacity-60"
          >
            <RotateCcw className={cn("h-4 w-4", reenviando && "animate-spin")} strokeWidth={2.5} aria-hidden="true" />
            {reenviando ? "Reenviando…" : "Reenviar código"}
          </button>
        </>
      )}

      {passo === 3 && (
        <>
          <TituloAuth titulo="Nova senha" subtitulo="Crie uma senha forte para proteger sua conta." />
          <form onSubmit={salvarSenha} noValidate className="space-y-4">
            <div>
              <CampoSenha
                id="nova-senha" label="Nova senha" autoComplete="new-password" placeholder="Crie uma senha"
                value={novaSenha} onChange={(e) => setNovaSenha(e.target.value)}
                erro={touched && nivelSenha === "weak" && "Escolha uma senha mais forte"}
              />
              {novaSenha && (
                <div className="mt-3">
                  <PasswordStrengthMeter value={novaSenha} onChange={({ level }) => setNivelSenha(level)} />
                </div>
              )}
            </div>
            <CampoSenha
              id="conf-senha" label="Confirmar nova senha" autoComplete="new-password" placeholder="Repita a senha"
              value={confirmar} onChange={(e) => setConfirmar(e.target.value)}
              erro={touched && novaSenha !== confirmar && "As senhas não conferem"}
            />
            <Button type="submit" className="!mt-6 w-full" size="lg">Salvar nova senha</Button>
          </form>
        </>
      )}

      {passo === 4 && (
        <div className="py-2 text-center">
          <span className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-surface-green">
            <CheckCircle2 className="h-10 w-10 text-success" strokeWidth={2} aria-hidden="true" />
          </span>
          <h2 className="text-[26px] font-extrabold tracking-tight text-foreground">Fluxo concluído</h2>
          <p className="mt-2 text-[14px] leading-relaxed text-muted-foreground">
            Esta é uma demonstração: sua senha <span className="font-semibold text-foreground">não</span> foi alterada.
            Entre com a senha atual ou troque-a em Perfil › Alterar senha.
          </p>
          <Link to="/login" className={cn(buttonVariants({ size: "lg" }), "mt-8 w-full")}>
            Ir para o login
          </Link>
        </div>
      )}
    </AuthLayout>
  );
}
