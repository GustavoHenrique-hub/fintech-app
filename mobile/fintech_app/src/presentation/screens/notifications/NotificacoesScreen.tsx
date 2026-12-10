import React from "react";
import { Text, View } from "react-native";
import { Bell, CheckCircle2, Sparkles } from "lucide-react-native";
import { formatDataCurta } from "../../../core/utils/date";
import { Badge, Card, EmptyState, Header, ScreenContainer } from "../../components/ui";
import { useNotificacoes } from "../../hooks/useFinanceData";
import { useTheme } from "../../providers/ThemeProvider";

export function NotificacoesScreen() {
  const { colors } = useTheme();
  const { data: notificacoes = [], refetch, isRefetching } = useNotificacoes();

  return (
    <ScreenContainer scrollable refreshing={isRefetching} onRefresh={() => refetch()}>
      <Header title="Notificações" subtitle="Alertas de extratos, caixinhas e metas" showBack />

      {notificacoes.length > 0 ? (
        <View className="mt-2 gap-3">
          {notificacoes.map((n) => (
            <Card key={n.id} variant={n.lida ? "default" : "purple"} padding="md">
              <View className="flex-row items-start gap-3">
                <View className="mt-0.5 h-10 w-10 items-center justify-center rounded-xl bg-card">
                  {n.lida ? (
                    <CheckCircle2 size={18} color={colors.success} />
                  ) : (
                    <Sparkles size={18} color={colors.primaryFg} />
                  )}
                </View>
                <View className="flex-1">
                  <View className="flex-row items-center justify-between gap-2">
                    <Text className="flex-1 font-bold text-[14px] text-foreground">
                      {n.titulo || "Aviso FinSight"}
                    </Text>
                    <Text className="font-sans text-[11px] text-muted-foreground">
                      {formatDataCurta(n.criadoEm)}
                    </Text>
                  </View>
                  <Text className="mt-1 font-sans text-[13px] leading-[18px] text-muted-foreground">
                    {n.mensagem}
                  </Text>
                  <View className="mt-2">
                    <Badge variant="neutral" label={n.canal.toUpperCase()} />
                  </View>
                </View>
              </View>
            </Card>
          ))}
        </View>
      ) : (
        <EmptyState
          icon={<Bell size={24} color={colors.primaryFg} />}
          title="Nenhuma notificação por enquanto"
          description="Quando um extrato terminar de ser lido pela IA ou uma caixinha debitar, avisaremos aqui."
          className="mt-4"
        />
      )}
    </ScreenContainer>
  );
}
