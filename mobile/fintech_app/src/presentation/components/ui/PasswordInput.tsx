import React, { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Check, Eye, EyeOff, Lock } from "lucide-react-native";
import { haptics } from "../../../core/haptics/haptics";
import { cn } from "../../../core/utils/cn";
import { classificarForcaSenha } from "../../../domain/rules";
import { useTheme } from "../../providers/ThemeProvider";
import { InputText, type InputTextProps } from "./InputText";

export interface PasswordInputProps extends Omit<InputTextProps, "secureTextEntry" | "rightElement"> {
  showStrengthMeter?: boolean;
}

export function PasswordInput({
  showStrengthMeter = false,
  value = "",
  ...rest
}: PasswordInputProps) {
  const [visible, setVisible] = useState(false);
  const { colors } = useTheme();
  const forca = showStrengthMeter ? classificarForcaSenha(value) : null;

  const strengthBarColor =
    forca?.nivel === "forte"
      ? "bg-success"
      : forca?.nivel === "boa"
        ? "bg-info"
        : forca?.nivel === "media"
          ? "bg-warning"
          : "bg-destructive";

  const strengthTextColor =
    forca?.nivel === "forte"
      ? "text-success"
      : forca?.nivel === "boa"
        ? "text-info"
        : forca?.nivel === "media"
          ? "text-warning"
          : "text-destructive";

  return (
    <View className="w-full">
      <InputText
        value={value}
        secureTextEntry={!visible}
        autoCapitalize="none"
        autoCorrect={false}
        leftIcon={<Lock size={18} color={colors.mutedForeground} />}
        rightElement={
          <Pressable
            onPress={() => {
              haptics.selection();
              setVisible((v) => !v);
            }}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={visible ? "Ocultar senha" : "Mostrar senha"}
            className="p-1"
          >
            {visible ? (
              <EyeOff size={18} color={colors.mutedForeground} />
            ) : (
              <Eye size={18} color={colors.mutedForeground} />
            )}
          </Pressable>
        }
        {...rest}
      />

      {showStrengthMeter && forca && value.length > 0 ? (
        <View className="mt-2.5">
          <View className="flex-row items-center gap-1.5">
            {[1, 2, 3, 4].map((seg) => (
              <View
                key={seg}
                className={cn(
                  "h-1.5 flex-1 rounded-full",
                  seg <= forca.pontuacao ? strengthBarColor : "bg-muted",
                )}
              />
            ))}
            <Text className={cn("ml-2 font-semibold text-[12px]", strengthTextColor)}>
              {forca.rotulo}
            </Text>
          </View>

          <View className="mt-2 flex-row flex-wrap gap-1.5">
            {[
              { ok: forca.requisitos.minCaracteres, label: "8+ caracteres" },
              { ok: forca.requisitos.maiuscula, label: "Maiúscula" },
              { ok: forca.requisitos.numero, label: "Número" },
            ].map((req) => (
              <View
                key={req.label}
                className={cn(
                  "flex-row items-center gap-1 rounded-full px-2.5 py-1",
                  req.ok ? "bg-surface-green" : "bg-muted",
                )}
              >
                {req.ok ? <Check size={11} color={colors.success} strokeWidth={2.5} /> : null}
                <Text
                  className={cn(
                    "font-medium text-[11px]",
                    req.ok ? "text-success" : "text-muted-foreground",
                  )}
                >
                  {req.label}
                </Text>
              </View>
            ))}
          </View>
        </View>
      ) : null}
    </View>
  );
}
