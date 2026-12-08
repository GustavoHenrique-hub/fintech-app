import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, FileText, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";

const SECOES = [
  {
    titulo: "1. Aceitação dos Termos",
    paragrafos: [
      "Estes Termos de Uso regulam o acesso e a utilização do aplicativo e plataforma web FinSight. Ao criar uma conta ou utilizar nossos recursos, você concorda integralmente com estes Termos e com a nossa Política de Privacidade.",
      "Caso não concorde com alguma disposição, recomendamos que não utilize o serviço.",
    ],
  },
  {
    titulo: "2. Natureza do Serviço",
    paragrafos: [
      "O FinSight é uma ferramenta digital de organização e controle financeiro pessoal, projetada para ajudar você a registrar transações, importar extratos, acompanhar saldos e visualizar análises de gastos.",
      "O FinSight NÃO é instituição financeira, banco, instituição de pagamento, corretora de valores ou prestador de consultoria de investimentos, tributária ou jurídica. O aplicativo não movimenta dinheiro, não realiza transferências, pagamentos ou operações bancárias em seu nome e não oferece recomendações personalizadas de investimento.",
    ],
  },
  {
    titulo: "3. Cadastro, Elegibilidade e Responsabilidade pelas Credenciais",
    paragrafos: [
      "Para utilizar o FinSight, você deve ser maior de 18 anos e fornecer informações verdadeiras, completas e atualizadas durante o cadastro.",
    ],
    itens: [
      "Suas credenciais de acesso (e-mail e senha) são pessoais e intransferíveis.",
      "Você é responsável por manter a confidencialidade da sua senha e por todas as atividades realizadas em sua conta.",
      "Em caso de suspeita de acesso indevido, altere sua senha imediatamente em Perfil → Segurança → Alterar senha.",
    ],
  },
  {
    titulo: "4. Dados Financeiros, Extratos e Recursos de Inteligência Artificial",
    paragrafos: [
      "As análises, categorizações automáticas e extratos importados com apoio de inteligência artificial têm caráter exclusivamente informativo e de organização pessoal.",
      "Cabe a você conferir a exatidão dos valores, datas e categorias registradas no aplicativo antes de tomar qualquer decisão financeira.",
    ],
  },
  {
    titulo: "5. Integrações Opcionais de Terceiros",
    paragrafos: [
      "A vinculação com serviços externos opcionais, como Telegram e WhatsApp, depende da sua autorização expressa e está sujeita também aos termos de uso e políticas de privacidade das respectivas plataformas.",
      "Você pode desativar essas integrações a qualquer momento diretamente em Perfil → Integrações.",
    ],
  },
  {
    titulo: "6. Uso Adequado e Propriedade Intelectual",
    paragrafos: [
      "Todo o software, design, marcas, logotipos e demais conteúdos do FinSight pertencem ao FinSight ou a seus licenciadores, sendo protegidos pela legislação de propriedade intelectual.",
      "É vedado utilizar o aplicativo para finalidades ilícitas, tentar contornar mecanismos de segurança, realizar engenharia reversa não autorizada ou comprometer a disponibilidade da plataforma.",
    ],
  },
  {
    titulo: "7. Exclusão de Conta e Encerramento",
    paragrafos: [
      "Você pode encerrar sua conta a qualquer momento diretamente no aplicativo, em Perfil → Excluir conta, mediante confirmação da sua senha atual. A exclusão encerra imediatamente as sessões ativas e promove a anonimização dos seus dados pessoais, conforme descrito na Política de Privacidade.",
      "O FinSight reserva-se o direito de suspender ou encerrar contas em caso de violação destes Termos, fraude ou determinação legal.",
    ],
  },
  {
    titulo: "8. Disponibilidade e Limitação de Responsabilidade",
    paragrafos: [
      "Empregamos esforços razoáveis para manter o FinSight seguro e disponível, mas o serviço pode passar por manutenções programadas ou indisponibilidades temporárias fora do nosso controle.",
      "Nos limites permitidos pela legislação brasileira, o FinSight não se responsabiliza por decisões financeiras tomadas com base nas informações registradas pelo usuário ou por falhas decorrentes de serviços de terceiros.",
    ],
  },
  {
    titulo: "9. Alterações e Legislação Aplicável",
    paragrafos: [
      "Podemos atualizar estes Termos periodicamente para refletir melhorias do aplicativo ou mudanças legais. A versão vigente estará sempre acessível em /termos e em Perfil → Legal e privacidade.",
      "Estes Termos são regidos pelas leis da República Federativa do Brasil, incluindo o Código de Defesa do Consumidor e a Lei Geral de Proteção de Dados (Lei nº 13.709/2018), elegendo-se o foro do domicílio do usuário para dirimir eventuais controvérsias.",
    ],
  },
];

export default function TermosPage() {
  const navigate = useNavigate();

  const handleVoltar = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate("/login");
    }
  };

  return (
    <div className="min-h-[100dvh] bg-background text-foreground">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        <header className="flex items-center justify-between gap-3 mb-8">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            leftIcon={ArrowLeft}
            onClick={handleVoltar}
          >
            Voltar
          </Button>

          <Link
            to="/login"
            className="inline-flex items-center gap-2 text-[13px] font-semibold text-primary hover:underline"
          >
            <div className="w-7 h-7 rounded-lg bg-primary flex items-center justify-center shadow-sm shadow-primary/30">
              <TrendingUp className="w-4 h-4 text-primary-foreground" strokeWidth={2.25} />
            </div>
            <span>Ir para o login</span>
          </Link>
        </header>

        <div className="card-soft p-5 sm:p-8 mb-6">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-xl bg-surface-purple text-primary flex items-center justify-center shrink-0">
              <FileText className="w-5 h-5" strokeWidth={2.25} />
            </div>
            <div>
              <p className="section-label">Condições de Utilização</p>
              <h1 className="text-[22px] sm:text-[26px] font-extrabold tracking-tight text-foreground leading-tight">
                Termos de Uso
              </h1>
            </div>
          </div>
          <p className="text-[12.5px] text-muted-foreground">
            Última atualização: abril de 2026 · Aplicável ao aplicativo e plataforma web FinSight.
          </p>
        </div>

        <main className="space-y-4">
          {SECOES.map((secao) => (
            <section key={secao.titulo} className="card-soft p-5 sm:p-6 space-y-3">
              <h2 className="text-[15px] sm:text-[16px] font-extrabold text-foreground tracking-tight">
                {secao.titulo}
              </h2>
              {secao.paragrafos.map((p) => (
                <p key={p} className="text-[13.5px] text-muted-foreground leading-relaxed">
                  {p}
                </p>
              ))}
              {secao.itens && (
                <ul className="list-disc pl-5 space-y-1.5 text-[13.5px] text-muted-foreground leading-relaxed">
                  {secao.itens.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </main>

        <footer className="mt-8 pt-6 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-3 text-[12px] text-muted-foreground">
          <span>FinSight · Controle Financeiro Pessoal</span>
          <div className="flex items-center gap-4">
            <Link to="/privacidade" className="font-semibold text-primary hover:underline">
              Política de Privacidade
            </Link>
            <Link to="/login" className="font-semibold text-foreground hover:underline">
              Acessar conta
            </Link>
          </div>
        </footer>
      </div>
    </div>
  );
}
