import React from "react";
import { Pressable, Text, View } from "react-native";
import {
  CheckCircle2,
  ChevronRight,
  Circle,
  Landmark,
  Package,
  PlusCircle,
  Trophy,
} from "lucide-react-native";
import { haptics } from "../../../core/haptics/haptics";
import { cn } from "../../../core/utils/cn";
import type { FirstStepId } from "../../../domain/entities";
import { useTheme } from "../../providers/ThemeProvider";
import { useTutorialStore } from "../../stores/tutorialStore";
import { Badge, Card, ProgressBar } from "../ui";

export interface PrimeirosPassosCardProps {
  hasBanks: boolean;
  hasTransactions: boolean;
  hasBudgetOrGoal: boolean;
  onPressBank: () => void;
  onPressTransaction: () => void;
  onPressBudgetOrGoal: () => void;
}

export function PrimeirosPassosCard({
  hasBanks,
  hasTransactions,
  hasBudgetOrGoal,
  onPressBank,
  onPressTransaction,
  onPressBudgetOrGoal,
}: PrimeirosPassosCardProps) {
  const completedStore = useTutorialStore((s) => s.completedFirstSteps);
  const dismissed = useTutorialStore((s) => s.firstStepsDismissed);
  const dismissFirstSteps = useTutorialStore((s) => s.dismissFirstSteps);
  const { colors } = useTheme();

  if (dismissed) return null;

  const steps: Array<{
    id: FirstStepId;
    done: boolean;
    title: string;
    subtitle: string;
    icon: React.ReactNode;
    onPress: () => void;
  }> = [
    {
      id: "bank",
      done: hasBanks || completedStore.bank,
      title: "Vincular seu banco",
      subtitle: "Personalize o Palco com a cor e saldo da sua conta",
      icon: <Landmark size={16} color={colors.primaryFg} />,
      onPress: onPressBank,
    },
    {
      id: "transaction",
      done: hasTransactions || completedStore.transaction,
      title: "Fazer 1º lançamento ou importar extrato",
      subtitle: "Veja seus gráficos e saldo livre ganharem vida",
      icon: <PlusCircle size={16} color={colors.primaryFg} />,
      onPress: onPressTransaction,
    },
    {
      id: "budget_or_goal",
      done: hasBudgetOrGoal || completedStore.budget_or_goal,
      title: "Criar 1ª caixinha ou meta",
      subtitle: "Defina um limite mensal ou um objetivo de economia",
      icon: <Package size={16} color={colors.primaryFg} />,
      onPress: onPressBudgetOrGoal,
    },
  ];

  const doneCount = steps.filter((s) => s.done).length;
  const allDone = doneCount === steps.length;

  if (allDone) {
    return (
      <Card variant="green" className="mb-5">
        <View className="flex-row items-center justify-between">
          <View className="flex-1 flex-row items-center gap-3">
            <View className="h-11 w-11 items-center justify-center rounded-2xl bg-card">
              <Trophy size={22} color="#D4A400" />
            </View>
            <View className="flex-1">
              <Text className="font-bold text-[15px] text-foreground">
                Tudo pronto! 3 de 3 concluídos
              </Text>
              <Text className="mt-0.5 font-sans text-[12px] text-muted-foreground">
                Você já domina o essencial do FinSight.
              </Text>
            </View>
          </View>
          <Pressable
            onPress={() => {
              haptics.light();
              dismissFirstSteps();
            }}
            className="ml-2 rounded-full bg-card px-3 py-1.5"
          >
            <Text className="font-semibold text-[12px] text-success">Dispensar</Text>
          </Pressable>
        </View>
      </Card>
    );
  }

  return (
    <Card className="mb-5">
      <View className="flex-row items-center justify-between">
        <Text className="font-bold text-[15px] text-foreground">Primeiros passos</Text>
        <Badge variant="purple" label={`${doneCount} de ${steps.length}`} />
      </View>

      <ProgressBar value={(doneCount / steps.length) * 100} tone="primary" height="sm" className="mt-2.5" />

      <View className="mt-3 gap-2">
        {steps.map((step) => (
          <Pressable
            key={step.id}
            onPress={() => {
              haptics.light();
              step.onPress();
            }}
            style={({ pressed }) => (!step.done && pressed ? { opacity: 0.78 } : undefined)}
            className={cn(
              "min-h-[54px] flex-row items-center rounded-2xl px-3 py-2.5",
              step.done ? "bg-surface-green/60" : "bg-muted/60",
            )}
          >
            <View className="mr-3">
              {step.done ? (
                <CheckCircle2 size={20} color={colors.success} />
              ) : (
                <Circle size={20} color={colors.mutedForeground} />
              )}
            </View>
            <View className="flex-1">
              <Text
                className={cn(
                  "font-semibold text-[13px]",
                  step.done ? "text-muted-foreground line-through" : "text-foreground",
                )}
              >
                {step.title}
              </Text>
              <Text className="mt-0.5 font-sans text-[11px] text-muted-foreground">
                {step.subtitle}
              </Text>
            </View>
            {!step.done ? <ChevronRight size={16} color={colors.mutedForeground} /> : null}
          </Pressable>
        ))}
      </View>
    </Card>
  );
}
