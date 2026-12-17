import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";

import { AuthLayout } from "@/components/auth/AuthLayout";
import { AvisoErro, CampoSenha, CampoTexto, TituloAuth } from "@/components/auth/campos";
import { Button } from "@/components/ui/button";
import { authService } from "@/services";
import { useAuth } from "@/context/AuthContext";
import type { LoginRequest } from "@/types/api";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [touched, setTouched] = useState(false);

  const { saveSession } = useAuth();
  const navigate = useNavigate();

  const emailValido = email.trim().includes("@");
  const erroEmail = touched && !emailValido && "Informe um e-mail válido";
  const erroSenha = touched && senha.length < 1 && "Informe sua senha";

  const { mutate: fazerLogin, isPending, isError, error } = useMutation({
    mutationFn: (dto: LoginRequest) => authService.login(dto),
    onSuccess: (data) => {
      saveSession(data);
      navigate("/", { replace: true });
    },
  });

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setTouched(true);
    if (!emailValido || senha.length < 1) return;
    fazerLogin({ email: email.trim(), senha });
  };

  const status = error?.response?.status;
  const mensagemErro = !isError
    ? null
    : status === 401
      ? "E-mail ou senha inválidos. Confira os dados e tente de novo."
      : status === undefined
        ? "Não foi possível falar com o servidor. Verifique sua conexão."
        : "Não foi possível entrar agora. Tente novamente em instantes.";

  return (
    <AuthLayout>
      <TituloAuth titulo="Bem-vindo de volta" subtitulo="Entre para ver suas contas e lançamentos." />

      {mensagemErro && <AvisoErro>{mensagemErro}</AvisoErro>}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <CampoTexto
          id="login-email"
          label="E-mail"
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          placeholder="voce@email.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          erro={erroEmail}
        />

        <CampoSenha
          id="login-senha"
          label="Senha"
          autoComplete="current-password"
          placeholder="Sua senha"
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
          erro={erroSenha}
          extra={
            <Link to="/esqueci-senha" className="-my-2 py-2 text-[13px] font-semibold text-primary hover:underline">
              Esqueci a senha
            </Link>
          }
        />

        <Button type="submit" className="!mt-6 w-full" size="lg" loading={isPending}>
          Entrar
        </Button>
      </form>

      <p className="mt-6 text-center text-[14px] text-muted-foreground">
        Ainda não tem conta?{" "}
        <Link to="/cadastro" className="font-bold text-primary hover:underline">
          Criar conta grátis
        </Link>
      </p>

      {/* Links legais */}
      <p className="mt-6 text-center text-[11.5px] leading-relaxed text-muted-foreground">
        Ao continuar, você concorda com nossos{" "}
        <Link to="/termos" className="underline transition-colors hover:text-foreground">
          Termos de Uso
        </Link>{" "}
        e{" "}
        <Link to="/privacidade" className="underline transition-colors hover:text-foreground">
          Política de Privacidade
        </Link>
        .
      </p>
    </AuthLayout>
  );
}
