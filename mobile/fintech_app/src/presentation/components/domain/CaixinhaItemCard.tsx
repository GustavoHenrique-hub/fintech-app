import React from "react";
import { Text, View } from "react-native";
import { Repeat } from "lucide-react-native";
import type { ResumoCaixinhaItem } from "../../../domain/entities";
import { useTheme } from "../../providers/ThemeProvider";
import { Badge, Card, CategoryIcon, MoneyText, ProgressBar } from "../ui";

export interface CaixinhaItemCardProps {
  item: ResumoCaixinhaItem;
  onPress?: (item: ResumoCaixinhaItem) => void;
}

export function CaixinhaItemCard({ item }: CaixinhaItemCardProps) {
  const { colors } = useTheme();

  const statusBadge =
    item.status === "ESTOURADA"
      ? { variant: "pink" as const, label: "Estourada" }
      : item.status === "LIMITE_ALCANCADO"
        ? { variant: "yellow" as const, label: "No limite" }
        : item.status === "PROXIMO_DO_LIMITE"
          ? { variant: "yellow" as const, label: `${item.percentualConsumido}%` }
          : { variant: "green" as const, label: `${item.percentualConsumido}%` };

  return (
    <Card padding="md" className="mb-3">
      <View className="flex-row items-center justify-between">
        <View className="flex-1 flex-row items-center gap-3">
          <CategoryIcon
            iconKey={item.categoriaIcone}
            colorHex={item.categoriaCorHex ?? colors.primary}
            containerSize="md"
          />
          <View className="flex-1">
            <View className="flex-row items-center gap-1.5">
              <Text className="font-bold text-[15px] text-foreground" numberOfLines={1}>
                {item.categoriaNome}
              </Text>
              {item.debitoAutomatico ? (
                <Badge
                  variant="purple"
                  label={`Auto · dia ${item.diaDebito ?? 10}`}
                  icon={<Repeat size={10} color={colors.primaryFg} />}
                />
              ) : null}
            </View>
            <View className="mt-0.5 flex-row items-center gap-1">
              <MoneyText amount={item.valorGasto} size="xs" className="font-semibold text-foreground" />
              <Text className="font-sans text-[12px] text-muted-foreground">de</Text>
              <MoneyText amount={item.valorPlanejado} size="xs" className="text-muted-foreground" />
            </View>
          </View>
        </View>

        <Badge variant={statusBadge.variant} label={statusBadge.label} />
      </View>

      <ProgressBar value={item.percentualConsumido} tone="auto" height="md" className="mt-3" />

      <View className="mt-2 flex-row items-center justify-between">
        <Text className="font-sans text-[11px] text-muted-foreground">
          {item.valorExcedente > 0 ? "Excedido em" : "Resta reservar"}
        </Text>
        <MoneyText
          amount={item.valorExcedente > 0 ? item.valorExcedente : item.valorRestante}
          size="xs"
          className={item.valorExcedente > 0 ? "font-bold text-destructive" : "font-semibold text-success"}
        />
      </View>
    </Card>
  );
}
