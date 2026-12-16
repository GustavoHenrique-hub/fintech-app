import React from "react";
import { Pressable, Text, View } from "react-native";
import { Sparkles } from "lucide-react-native";
import { haptics } from "../../../core/haptics/haptics";
import { trackPress } from "../../../core/logger/logger";
import { cn } from "../../../core/utils/cn";
import { formatDataCurta } from "../../../core/utils/date";
import type { Categoria, Transacao } from "../../../domain/entities";
import { ehEstorno, ehMovimentoDeMeta, foiEstornada } from "../../../domain/rules";
import { useTheme } from "../../providers/ThemeProvider";
import { Badge, CategoryIcon, MoneyText } from "../ui";

export interface TransactionRowProps {
  transacao: Transacao;
  categoria?: Categoria | null;
  onPress?: (transacao: Transacao) => void;
  showDate?: boolean;
}

export function TransactionRow({
  transacao,
  categoria,
  onPress,
  showDate = true,
}: TransactionRowProps) {
  const { colors } = useTheme();
  const isEstorno = ehEstorno(transacao);
  const isEstornada = foiEstornada(transacao);
  const isMeta = ehMovimentoDeMeta(transacao);
  const isPendente =
    transacao.statusRevisao === "PENDENTE_REVISAO" ||
    transacao.statusRevisao === "EXTRAIDA" ||
    transacao.statusRevisao === "CLASSIFICADA";

  const titulo = transacao.estabelecimento || transacao.descricao || categoria?.nome || "Lançamento";

  return (
    <Pressable
      onPress={() => {
        if (!onPress) return;
        trackPress("TransactionRow", `transacao#${transacao.id}`);
        haptics.light();
        onPress(transacao);
      }}
      accessibilityRole="button"
      className="min-h-[66px] flex-row items-center px-4 py-3 active:bg-muted/60"
    >
      <CategoryIcon
        iconKey={isMeta ? "target" : categoria?.icone}
        colorHex={
          isMeta
            ? colors.primary
            : categoria?.corHex ?? (transacao.tipo === "RECEITA" ? colors.success : colors.primary)
        }
        containerSize="md"
      />

      <View className="mx-3 flex-1">
        <Text
          className={cn(
            "font-semibold text-[14px] text-foreground",
            isEstornada && "text-muted-foreground line-through",
          )}
          numberOfLines={1}
        >
          {titulo}
        </Text>

        <View className="mt-1 flex-row flex-wrap items-center gap-1.5">
          <Text className="font-sans text-[12px] text-muted-foreground" numberOfLines={1}>
            {categoria?.nome ?? (isMeta ? "Meta" : "Geral")}
            {showDate ? ` · ${formatDataCurta(transacao.dataTransacao)}` : ""}
          </Text>

          {isPendente ? <Badge variant="yellow" label="Para revisar" /> : null}
          {isEstornada ? <Badge variant="neutral" label="Estornada" /> : null}
          {isEstorno ? <Badge variant="purple" label="Estorno" /> : null}
          {transacao.vinculo === "CAIXINHA_DEBITO_AUTO" ? (
            <Badge variant="purple" label="Auto" />
          ) : null}
          {isMeta ? <Badge variant="green" label="Meta" /> : null}
        </View>
      </View>

      <View className="items-end">
        <MoneyText
          amount={transacao.valor}
          signed={transacao.tipo}
          size="md"
          className={cn(isEstornada && "text-muted-foreground line-through")}
        />
        {typeof transacao.confiancaIa === "number" && transacao.confiancaIa > 0 && isPendente ? (
          <View className="mt-0.5 flex-row items-center gap-0.5">
            <Sparkles size={10} color={colors.primaryFg} />
            <Text className="font-medium text-[10px] text-primary-fg">
              IA {transacao.confiancaIa}%
            </Text>
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}
