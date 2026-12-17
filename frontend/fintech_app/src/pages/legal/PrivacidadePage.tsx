import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, ShieldCheck, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";

const SECOES = [
  {
    titulo: "1. Introdução e Compromisso com a Privacidade",
    paragrafos: [
      "Esta Política de Privacidade descreve como o FinSight coleta, utiliza, armazena, compartilha e protege os dados pessoais de seus usuários, em conformidade com a Lei Geral de Proteção de Dados Pessoais — LGPD (Lei nº 13.709/2018) e demais normas brasileiras aplicáveis.",
      "Ao criar uma conta ou utilizar o FinSight, você declara estar ciente das práticas descritas neste documento.",
    ],
  },
  {
    titulo: "2. Dados Pessoais Coletados",
    paragrafos: [
      "Para viabilizar o controle financeiro pessoal no FinSight, coletamos apenas os dados necessários à prestação do serviço:",
    ],
    itens: [
      "Dados cadastrais e de identificação: nome completo, CPF e data de nascimento.",
      "Dados de contato: endereço de e-mail e número de telefone (opcional).",
      "Dados financeiros informados ou importados por você: instituições/contas cadastradas, saldos, extratos bancários (PDF, planilhas ou CSV), transações, categorias e metas de economia.",
      "Dados de autenticação e segurança: credenciais criptografadas, tokens de sessão e registros técnicos essenciais para proteção da conta.",
    ],
  },
  {
    titulo: "3. Finalidades e Bases Legais do Tratamento",
    paragrafos: [
      "Seus dados pessoais são tratados estritamente para as seguintes finalidades, respaldadas nas bases legais previstas no art. 7º da LGPD:",
    ],
    itens: [
      "Execução de contrato: autenticação, gestão de perfil, consolidação de saldos, categorização de transações, relatórios e análises financeiras pessoais.",
      "Consentimento expresso: ativação de integrações opcionais (como bots de Telegram e WhatsApp) e recursos que dependam de autorização específica.",
      "Cumprimento de obrigação legal ou regulatória: manutenção de registros mínimos exigidos por lei e atendimento a ordens de autoridades competentes.",
      "Legítimo interesse e prevenção à fraude: proteção de sessões, integridade do sistema e segurança das contas.",
    ],
  },
  {
    titulo: "4. Processamento de Extratos por Inteligência Artificial",
    paragrafos: [
      "Quando você importa extratos bancários no FinSight, o conteúdo do arquivo pode ser processado por modelos de inteligência artificial exclusivamente para extrair lançamentos, identificar estabelecimentos e sugerir categorias financeiras para a sua própria visualização.",
      "O FinSight não comercializa seus dados financeiros nem utiliza seus extratos para fins publicitários de terceiros. Você pode revisar, editar ou remover transações e extratos importados a qualquer momento.",
    ],
  },
  {
    titulo: "5. Integrações Opcionais (Telegram e WhatsApp)",
    paragrafos: [
      "O FinSight oferece integrações opcionais com Telegram e WhatsApp para facilitar o registro rápido de despesas e consultas financeiras.",
      "Essas integrações são desativadas por padrão e somente passam a operar mediante consentimento expresso e vinculação voluntária realizada por você na aba Perfil → Integrações. Você pode revogar o consentimento e desvincular os canais a qualquer momento, interrompendo imediatamente o recebimento e envio de mensagens por essas plataformas.",
    ],
  },
  {
    titulo: "6. Direitos do Titular (Art. 18 da LGPD)",
    paragrafos: [
      "Nos termos do art. 18 da LGPD, você tem direito a solicitar, a qualquer momento:",
    ],
    itens: [
      "Confirmação da existência de tratamento e acesso aos seus dados pessoais.",
      "Correção de dados incompletos, inexatos ou desatualizados (e-mail e telefone podem ser editados diretamente em Perfil).",
      "Anonimização, bloqueio ou eliminação de dados desnecessários, excessivos ou tratados em desconformidade com a lei.",
      "Portabilidade dos dados, observadas as normas da Autoridade Nacional de Proteção de Dados (ANPD).",
      "Informação sobre entidades públicas e privadas com as quais eventualmente haja compartilhamento e sobre a possibilidade de não fornecer consentimento.",
      "Revogação do consentimento previamente concedido, sem prejuízo da licitude do tratamento anterior.",
    ],
  },
  {
    titulo: "7. Exclusão de Conta e Anonimização",
    paragrafos: [
      "Você pode solicitar a exclusão definitiva da sua conta diretamente pelo aplicativo, sem burocracia, acessando Perfil → Excluir conta e confirmando sua senha atual.",
      "Ao confirmar a exclusão, todas as suas sessões ativas são revogadas imediatamente, a conta é desativada de forma irreversível e seus dados pessoais identificáveis (como nome, CPF, e-mail, telefone e vínculos de mensageria) são anonimizados.",
    ],
  },
  {
    titulo: "8. Retenção de Dados e Segurança",
    paragrafos: [
      "Adotamos medidas técnicas e administrativas adequadas para proteger seus dados contra acessos não autorizados, perda, alteração ou divulgação indevida, incluindo armazenamento seguro de senhas com hash criptográfico e comunicação protegida por TLS.",
      "Após a exclusão da conta, registros estritamente necessários para cumprimento de obrigações legais, contábeis, fiscais ou exercício regular de direitos poderão ser mantidos pelo prazo legal aplicável, preferencialmente de forma anonimizada.",
    ],
  },
  {
    titulo: "9. Canal de Contato e Encarregado (DPO)",
    paragrafos: [
      "Para dúvidas sobre esta Política de Privacidade, solicitações de direitos previstos na LGPD ou contato com o Encarregado pelo Tratamento de Dados Pessoais (DPO), escreva para privacidade@finsight.app.",
      "Caso esta política seja atualizada de forma relevante, informaremos no aplicativo com destaque à data da última revisão.",
    ],
  },
];

export default function PrivacidadePage() {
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
              <ShieldCheck className="w-5 h-5" strokeWidth={2.25} />
            </div>
            <div>
              <p className="section-label">LGPD · Lei nº 13.709/2018</p>
              <h1 className="text-[22px] sm:text-[26px] font-extrabold tracking-tight text-foreground leading-tight">
                Política de Privacidade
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
          <span>FinSight · Privacidade e Proteção de Dados</span>
          <div className="flex items-center gap-4">
            <Link to="/termos" className="font-semibold text-primary hover:underline">
              Termos de Uso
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
