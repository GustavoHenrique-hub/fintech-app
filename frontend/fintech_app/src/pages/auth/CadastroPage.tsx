// Cadastro em 3 passos: dados pessoais → senha → banco (opcional) → sucesso.
//
// Correção desta versão: o passo 3 mandava para POST /contas um corpo que o
// backend recusava (sem usuarioCode e bancoCode, que são @NotNull/@NotBlank no
// ContaFinanceiraRequestDTO, e com campos que ele não conhece: nome, ativa).
// Agora o corpo segue o DTO e usa a sessão criada pelo auto-login.
import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Building2, Check, CheckCircle2, Search } from "lucide-react";
import { useMutation, useQuery } from "@tanstack/react-query";

import { AuthLayout } from "@/components/auth/AuthLayout";
import { AvisoErro, Campo, CampoSenha, CampoTexto, TituloAuth, classeInput } from "@/components/auth/campos";
import { Button } from "@/components/ui/button";
import { InputTelefone } from "@/components/ui/input-telefone";
import { InputMonetario } from "@/components/ui/input-monetario";
import { PasswordStrengthMeter, type NivelSenha } from "@/components/ui/password-strength-meter";
import { telefoneValido } from "@/lib/telefone";
import { getBancoColor, getBancoLogoUrl } from "@/lib/banco-utils";
import { corTextoSobre } from "@/lib/cor";
import { cn } from "@/lib/utils";
import { authService, bancoService, contaFinanceiraService, usuarioService } from "@/services";
import { useAuth } from "@/context/AuthContext";
import type { Banco, ContaFinanceiraRequest, TipoConta, UsuarioRequest } from "@/types/api";

type Passo = 1 | 2 | 3 | 4;

const PASSOS = [
  { numero: 1, label: "Seus dados" },
  { numero: 2, label: "Senha" },
  { numero: 3, label: "Banco" },
] as const;

const TIPOS_CONTA: { value: TipoConta; label: string }[] = [
  { value: "corrente", label: "Conta corrente" },
  { value: "poupanca", label: "Poupança" },
  { value: "cartao", label: "Cartão de crédito" },
  { value: "investimento", label: "Investimento" },
  { value: "dinheiro", label: "Dinheiro" },
];

function IndicadorPassos({ atual }: { atual: Passo }) {
  return (
    <ol className="mb-7 flex items-center" aria-label={`Passo ${Math.min(atual, 3)} de 3`}>
      {PASSOS.map((s, i) => {
        const feito = atual > s.numero;
        const ativo = atual === s.numero;
        return (
          <li key={s.numero} className="flex flex-1 items-center last:flex-none">
            <div className="flex flex-col items-center gap-1">
              <span
                aria-current={ativo ? "step" : undefined}
                className={cn(
                  "flex h-8 w-8 items-center justify-center rounded-full border-2 text-[13px] font-extrabold transition-colors duration-250",
                  feito || ativo ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-muted-foreground",
                )}
              >
                {feito ? <Check className="h-4 w-4" strokeWidth={3} /> : s.numero}
              </span>
              <span className={cn("whitespace-nowrap text-[12px] font-semibold", feito || ativo ? "text-primary" : "text-muted-foreground")}>
                {s.label}
              </span>
            </div>
            {i < PASSOS.length - 1 && (
              <span className={cn("mx-2 mb-5 h-0.5 flex-1 rounded-full transition-colors duration-250", feito ? "bg-primary" : "bg-border")} />
            )}
          </li>
        );
      })}
    </ol>
  );
}

function BancoLogo({ nome, size = 36 }: { nome: string | null | undefined; size?: number }) {
  const [erro, setErro] = useState(false);
  const url = getBancoLogoUrl(nome);
  const cor = getBancoColor(nome);
  if (!url || erro) {
    return (
      <span
        aria-hidden="true"
        className="flex shrink-0 items-center justify-center rounded-xl font-extrabold"
        style={{ width: size, height: size, backgroundColor: cor, color: corTextoSobre(cor), fontSize: size * 0.4 }}
      >
        {(nome ?? "B")[0].toUpperCase()}
      </span>
    );
  }
  return (
    <img
      src={url}
      alt=""
      onError={() => setErro(true)}
      className="shrink-0 rounded-xl border border-border bg-white object-contain p-1"
      style={{ width: size, height: size }}
    />
  );
}

function Voltar({ onClick, children = "Voltar" }: { onClick: () => void; children?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="-ml-2 mb-4 flex h-10 items-center gap-1.5 rounded-lg px-2 text-[14px] font-semibold text-muted-foreground transition-colors hover:text-foreground"
    >
      <ArrowLeft className="h-4 w-4" aria-hidden="true" /> {children}
    </button>
  );
}

const nomeSugerido = (banco: Banco, tipo: TipoConta) =>
  `${banco.nome} – ${TIPOS_CONTA.find((t) => t.value === tipo)?.label ?? ""}`;

export default function CadastroPage() {
  const [passo, setPasso] = useState<Passo>(1);
  const navigate = useNavigate();
  const { saveSession, user } = useAuth();

  // ── Passo 1: dados pessoais
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [telefone, setTelefone] = useState("");
  const [dataNascimento, setDataNascimento] = useState("");

  // ── Passo 2: senha
  const [senha, setSenha] = useState("");
  const [confirmar, setConfirmar] = useState("");
  const [nivelSenha, setNivelSenha] = useState<NivelSenha>("weak");

  // ── Passo 3: banco
  const [buscaBanco, setBuscaBanco] = useState("");
  const [bancoSelecionado, setBancoSelecionado] = useState<Banco | null>(null);
  const [tipoConta, setTipoConta] = useState<TipoConta>("corrente");
  const [saldoInicial, setSaldoInicial] = useState<number | undefined>(undefined);
  const [semSessao, setSemSessao] = useState(false);

  const [touched, setTouched] = useState(false);

  // Validações passo 1
  const nomeOk = nome.trim().split(" ").filter(Boolean).length >= 2;
  const emailOk = email.trim().includes("@");
  // Telefone é opcional, mas se preenchido precisa estar completo.
  const telefoneOk = !telefone || telefoneValido(telefone);
  const passo1Ok = nomeOk && emailOk && !!dataNascimento && telefoneOk;

  // Validações passo 2
  const passo2Ok = nivelSenha !== "weak" && senha === confirmar && senha.length >= 8;

  // Bancos da API (só busca quando autenticado — passo 3)
  const { data: bancos = [], isLoading: loadingBancos } = useQuery({
    queryKey: ["bancos"],
    queryFn: () => bancoService.listar(),
    enabled: passo === 3 && !!user,
    staleTime: Infinity,
  });

  const bancosFiltrados = bancos.filter((b) => !buscaBanco || b.nome?.toLowerCase().includes(buscaBanco.toLowerCase()));

  // POST /usuarios
  const { mutate: criarUsuario, isPending: criandoUsuario, error: erroCriacao } = useMutation({
    mutationFn: (dto: UsuarioRequest) => usuarioService.criar(dto),
    onSuccess: async () => {
      // Auto-login para obter o token antes do passo 3.
      try {
        const sessao = await authService.login({ email: email.trim(), senha });
        saveSession(sessao);
      } catch {
        // Cadastro feito, mas sem sessão: o passo de banco é pulado.
        setSemSessao(true);
      }
      setTouched(false);
      setPasso(3);
    },
  });

  // POST /contas
  const { mutate: vincularConta, isPending: vinculando, error: erroVinculo } = useMutation({
    mutationFn: (dto: ContaFinanceiraRequest) => contaFinanceiraService.criar(dto),
    onSuccess: () => setPasso(4),
  });

  // 18 anos atrás, em data local.
  const hoje = new Date();
  const maxNasc = `${hoje.getFullYear() - 18}-${String(hoje.getMonth() + 1).padStart(2, "0")}-${String(hoje.getDate()).padStart(2, "0")}`;

  const avancar = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setTouched(true);
    if (!passo1Ok) return;
    setTouched(false);
    setPasso(2);
  };

  const submeterCadastro = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setTouched(true);
    if (!passo2Ok) return;
    criarUsuario({
      nome: nome.trim(),
      email: email.trim(),
      senha,
      telefone: telefone || undefined, // já em E.164: "+5511987654321"
      dataNascimento: dataNascimento || undefined,
    });
  };

  const submeterBanco = () => {
    if (!bancoSelecionado || !user) return;
    vincularConta({
      usuarioId: user.idUsuario,
      usuarioCode: user.usuarioCode,
      bancoId: bancoSelecionado.id,
      bancoCode: bancoSelecionado.code,
      tipo: tipoConta,
      saldoInicial: saldoInicial ?? 0,
      padrao: true,
    });
  };

  const statusCriacao = erroCriacao?.response?.status;
  const mensagemCriacao = !erroCriacao
    ? null
    : statusCriacao === 409
      ? "Já existe uma conta com este e-mail."
      : erroCriacao.response?.data?.message ?? erroCriacao.response?.data?.error ?? "Não foi possível criar a conta. Tente novamente.";

  return (
    <AuthLayout largura="md">
      {passo < 4 && <IndicadorPassos atual={passo} />}

      {/* ── Passo 1 — Dados pessoais ─────────────────────────────────── */}
      {passo === 1 && (
        <>
          <TituloAuth titulo="Criar conta" subtitulo="Leva menos de um minuto." />
          <form onSubmit={avancar} noValidate className="space-y-4">
            <CampoTexto
              id="cad-nome" label="Nome completo" autoComplete="name" autoCapitalize="words"
              placeholder="Como está no seu documento" value={nome} onChange={(e) => setNome(e.target.value)}
              erro={touched && !nomeOk && "Informe nome e sobrenome"}
            />

            <CampoTexto
              id="cad-email" label="E-mail" type="email" inputMode="email" autoComplete="email" autoCapitalize="none"
              placeholder="voce@email.com" value={email} onChange={(e) => setEmail(e.target.value)}
              erro={touched && !emailOk && "Informe um e-mail válido"}
            />

            <Campo id="cad-telefone" label="Telefone (opcional)" ajuda="Usado para o bot do WhatsApp."
              erro={touched && !telefoneOk && "Número incompleto: informe o DDD e o número"}>
              <InputTelefone id="cad-telefone" value={telefone} onChange={setTelefone} invalid={touched && !telefoneOk} />
            </Campo>

            <CampoTexto
              id="cad-nasc" label="Data de nascimento" type="date" max={maxNasc}
              value={dataNascimento} onChange={(e) => setDataNascimento(e.target.value)}
              erro={touched && !dataNascimento && "Informe sua data de nascimento"}
            />

            <Button type="submit" className="!mt-6 w-full" size="lg">Continuar</Button>
          </form>
        </>
      )}

      {/* ── Passo 2 — Senha ──────────────────────────────────────────── */}
      {passo === 2 && (
        <>
          <Voltar onClick={() => { setTouched(false); setPasso(1); }} />
          <TituloAuth titulo="Crie sua senha" subtitulo="Use pelo menos 8 caracteres, misturando letras, números e símbolos." />

          {mensagemCriacao && <AvisoErro>{mensagemCriacao}</AvisoErro>}

          <form onSubmit={submeterCadastro} noValidate className="space-y-4">
            <div>
              <CampoSenha
                id="cad-senha" label="Senha" autoComplete="new-password" placeholder="Crie uma senha"
                value={senha} onChange={(e) => setSenha(e.target.value)}
                erro={touched && nivelSenha === "weak" && "Escolha uma senha mais forte"}
              />
              {senha && (
                <div className="mt-3">
                  <PasswordStrengthMeter value={senha} onChange={({ level }) => setNivelSenha(level)} />
                </div>
              )}
            </div>

            <CampoSenha
              id="cad-confirmar" label="Confirmar senha" autoComplete="new-password" placeholder="Repita a senha"
              value={confirmar} onChange={(e) => setConfirmar(e.target.value)}
              erro={touched && senha !== confirmar && "As senhas não conferem"}
            />

            <Button type="submit" className="!mt-6 w-full" size="lg" loading={criandoUsuario}>
              Criar conta
            </Button>
          </form>
        </>
      )}

      {/* ── Passo 3 — Vincular banco ─────────────────────────────────── */}
      {passo === 3 && (
        <>
          <TituloAuth
            titulo="Vincule seu banco"
            subtitulo={semSessao
              ? "Sua conta foi criada, mas não conseguimos entrar automaticamente. Pule este passo e vincule o banco depois de entrar."
              : "Escolha onde fica sua conta principal. Dá para adicionar outras depois."}
          />

          {erroVinculo && (
            <AvisoErro>{erroVinculo.response?.data?.error ?? "Não foi possível vincular a conta. Tente de novo ou pule este passo."}</AvisoErro>
          )}

          {!semSessao && (
            <>
              <div className="relative mb-3">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" strokeWidth={2.25} aria-hidden="true" />
                <input
                  type="search"
                  value={buscaBanco}
                  onChange={(e) => setBuscaBanco(e.target.value)}
                  placeholder="Buscar banco"
                  aria-label="Buscar banco"
                  className={cn(classeInput(), "pl-10")}
                />
              </div>

              <ul className="no-scrollbar max-h-[280px] divide-y divide-border overflow-y-auto rounded-2xl border border-border bg-card" aria-label="Bancos">
                {loadingBancos ? (
                  <li className="py-8 text-center text-[14px] text-muted-foreground">Carregando bancos…</li>
                ) : bancosFiltrados.length === 0 ? (
                  <li className="py-8 text-center text-[14px] text-muted-foreground">Nenhum banco encontrado</li>
                ) : (
                  bancosFiltrados.map((b) => {
                    const ativo = bancoSelecionado?.id === b.id;
                    return (
                      <li key={b.id}>
                        <button
                          type="button"
                          onClick={() => setBancoSelecionado(b)}
                          aria-pressed={ativo}
                          className={cn(
                            "flex min-h-[56px] w-full items-center gap-3 px-4 py-2.5 text-left transition-colors",
                            ativo ? "bg-surface-purple" : "hover:bg-secondary",
                          )}
                        >
                          <BancoLogo nome={b.nome} />
                          <span className="flex-1 text-[14px] font-semibold text-foreground">{b.nome}</span>
                          {ativo && <CheckCircle2 className="h-5 w-5 shrink-0 text-primary" strokeWidth={2.25} aria-hidden="true" />}
                        </button>
                      </li>
                    );
                  })
                )}
              </ul>

              {bancoSelecionado && (
                <div className="mt-5 space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-250">
                  <fieldset>
                    <legend className="mb-2 text-[13px] font-semibold text-foreground">Tipo de conta</legend>
                    <div className="grid grid-cols-2 gap-2">
                      {TIPOS_CONTA.map((t) => (
                        <button
                          key={t.value}
                          type="button"
                          onClick={() => setTipoConta(t.value)}
                          aria-pressed={tipoConta === t.value}
                          className={cn(
                            "h-11 rounded-xl border px-3 text-[14px] font-semibold transition-colors",
                            tipoConta === t.value
                              ? "border-primary bg-primary text-primary-foreground"
                              : "border-border bg-card text-foreground hover:bg-secondary",
                          )}
                        >
                          {t.label}
                        </button>
                      ))}
                    </div>
                  </fieldset>

                  <Campo id="cad-saldo" label="Saldo atual (opcional)" ajuda="Quanto tem hoje nesta conta.">
                    <InputMonetario id="cad-saldo" value={saldoInicial} onChange={setSaldoInicial} placeholder="R$ 0,00" />
                  </Campo>
                </div>
              )}
            </>
          )}

          <div className="mt-6 space-y-2">
            {!semSessao && (
              <Button className="w-full" size="lg" disabled={!bancoSelecionado} loading={vinculando} onClick={submeterBanco}>
                {bancoSelecionado ? `Vincular ${bancoSelecionado.nome}` : "Escolha um banco"}
              </Button>
            )}
            <Button variant={semSessao ? "primary" : "ghost"} className="w-full" size="lg" onClick={() => setPasso(4)}>
              {semSessao ? "Continuar" : "Pular por enquanto"}
            </Button>
          </div>
        </>
      )}

      {/* ── Passo 4 — Sucesso ────────────────────────────────────────── */}
      {passo === 4 && (
        <div className="py-2 text-center">
          <span className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-surface-green">
            <CheckCircle2 className="h-10 w-10 text-success" strokeWidth={2} aria-hidden="true" />
          </span>

          <h2 className="text-[26px] font-extrabold tracking-tight text-foreground">Conta criada!</h2>
          <p className="mt-2 text-[14px] leading-relaxed text-muted-foreground">
            Boas-vindas ao FinSight, <span className="font-semibold text-foreground">{nome.split(" ")[0]}</span>.
          </p>

          <div className="card-soft mt-6 flex items-center gap-3 p-4 text-left">
            {bancoSelecionado && !erroVinculo && !vinculando ? (
              <>
                <BancoLogo nome={bancoSelecionado.nome} size={40} />
                <div>
                  <p className="text-[14px] font-bold text-foreground">{nomeSugerido(bancoSelecionado, tipoConta)}</p>
                  <p className="mt-0.5 text-[13px] text-muted-foreground">Conta principal vinculada</p>
                </div>
              </>
            ) : (
              <>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-surface-purple text-primary">
                  <Building2 className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
                </span>
                <div>
                  <p className="text-[14px] font-bold text-foreground">Vincule um banco depois</p>
                  <p className="mt-0.5 text-[13px] text-muted-foreground">Na Visão geral ou em Perfil › Contas vinculadas</p>
                </div>
              </>
            )}
          </div>

          <Button className="mt-6 w-full" size="lg" onClick={() => navigate(user ? "/" : "/login", { replace: true })}>
            {user ? "Acessar minha conta" : "Ir para o login"}
          </Button>
        </div>
      )}

      {passo < 3 && (
        <p className="mt-6 text-center text-[14px] text-muted-foreground">
          Já tem uma conta?{" "}
          <Link to="/login" className="font-bold text-primary hover:underline">Entrar</Link>
        </p>
      )}

      <p className="mt-5 text-center text-[11.5px] leading-relaxed text-muted-foreground">
        Ao criar sua conta, você concorda com os{" "}
        <Link to="/termos" className="underline transition-colors hover:text-foreground">
          Termos de Uso
        </Link>{" "}
        e a{" "}
        <Link to="/privacidade" className="underline transition-colors hover:text-foreground">
          Política de Privacidade
        </Link>
        .
      </p>
    </AuthLayout>
  );
}
