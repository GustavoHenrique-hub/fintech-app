import React, { useEffect, useState } from "react";
import { Modal, Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Compass,
  HelpCircle,
  Lightbulb,
  Package,
  PlusCircle,
  Sparkles,
  Target,
  Wallet,
  X,
} from "lucide-react-native";
import { haptics } from "../../../core/haptics/haptics";
import { cn } from "../../../core/utils/cn";
import type { TourStepContent } from "../../../domain/entities";
import { useTheme } from "../../providers/ThemeProvider";
import { POST_SIGNUP_TOUR_STEPS } from "../../stores/tutorialContent";
import { useTutorialStore } from "../../stores/tutorialStore";
import { Badge, Button } from "../ui";

function StepIcon({ icon, color }: { icon: TourStepContent["icon"]; color: string }) {
  switch (icon) {
    case "wallet":
      return <Wallet size={30} color={color} />;
    case "plus":
      return <PlusCircle size={30} color={color} />;
    case "package":
      return <Package size={30} color={color} />;
    case "target":
      return <Target size={30} color={color} />;
    case "sparkles":
      return <Sparkles size={30} color={color} />;
  }
}

export function PostSignupTourModal() {
  const visible = useTutorialStore((s) => s.isTourModalVisible);
  const closeTourModal = useTutorialStore((s) => s.closeTourModal);
  const [index, setIndex] = useState(0);
  const { colors, themeVars } = useTheme();
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (visible) setIndex(0);
  }, [visible]);

  const step = POST_SIGNUP_TOUR_STEPS[index] ?? POST_SIGNUP_TOUR_STEPS[0]!;
  const isLast = index === POST_SIGNUP_TOUR_STEPS.length - 1;

  const handleNext = () => {
    if (isLast) {
      haptics.success();
      closeTourModal(true);
    } else {
      haptics.selection();
      setIndex((i) => Math.min(POST_SIGNUP_TOUR_STEPS.length - 1, i + 1));
    }
  };

  const handlePrev = () => {
    haptics.selection();
    setIndex((i) => Math.max(0, i - 1));
  };

  const handleSkip = () => {
    haptics.light();
    closeTourModal(true);
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={handleSkip}
    >
      <View
        style={[
          themeVars,
          { paddingTop: insets.top + 16, paddingBottom: Math.max(insets.bottom + 16, 28) },
        ]}
        className="flex-1 justify-end bg-black/65 px-4"
      >
        <View
          style={{ maxHeight: "88%" }}
          className="w-full rounded-[28px] border border-border bg-elevated p-6"
        >
          {/* Top bar */}
          <View className="flex-row items-center justify-between">
            <Badge
              variant="purple"
              label={`Passo ${step.stepNumber} de ${step.totalSteps}`}
              icon={<Sparkles size={11} color={colors.primaryFg} />}
            />
            <Pressable
              onPress={handleSkip}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Pular tutorial"
              className="flex-row items-center gap-1 rounded-full px-2.5 py-1 active:bg-muted"
            >
              <Text className="font-semibold text-[13px] text-muted-foreground">Pular</Text>
              <X size={15} color={colors.mutedForeground} />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} className="mt-4">
            {/* Hero Icon + Title */}
            <View className="flex-row items-center gap-3.5">
              <View className="h-16 w-16 items-center justify-center rounded-2xl bg-surface-purple">
                <StepIcon icon={step.icon} color={colors.primaryFg} />
              </View>
              <View className="flex-1">
                <Text className="font-medium text-[12px] uppercase tracking-wider text-primary-fg">
                  Guia rápido FinSight
                </Text>
                <Text className="mt-0.5 font-extrabold text-[20px] leading-[25px] text-foreground">
                  {step.title}
                </Text>
              </View>
            </View>

            {/* 3 Scannable Educational Cards: O que é / Para que serve / Como usar */}
            <View className="mt-5 gap-2.5">
              <View className="flex-row items-start gap-2.5 rounded-2xl bg-muted/65 p-3.5">
                <View className="mt-0.5">
                  <HelpCircle size={16} color={colors.primaryFg} />
                </View>
                <View className="flex-1">
                  <Text className="font-bold text-[12px] uppercase tracking-wide text-primary-fg">
                    O que é
                  </Text>
                  <Text className="mt-0.5 font-sans text-[13px] leading-[19px] text-foreground">
                    {step.what}
                  </Text>
                </View>
              </View>

              <View className="flex-row items-start gap-2.5 rounded-2xl bg-muted/65 p-3.5">
                <View className="mt-0.5">
                  <Lightbulb size={16} color={colors.warning} />
                </View>
                <View className="flex-1">
                  <Text className="font-bold text-[12px] uppercase tracking-wide text-warning-foreground">
                    Para que serve
                  </Text>
                  <Text className="mt-0.5 font-sans text-[13px] leading-[19px] text-foreground">
                    {step.why}
                  </Text>
                </View>
              </View>

              <View className="flex-row items-start gap-2.5 rounded-2xl bg-surface-purple/80 p-3.5">
                <View className="mt-0.5">
                  <Compass size={16} color={colors.success} />
                </View>
                <View className="flex-1">
                  <Text className="font-bold text-[12px] uppercase tracking-wide text-success">
                    Como usar
                  </Text>
                  <Text className="mt-0.5 font-sans text-[13px] leading-[19px] text-foreground">
                    {step.how}
                  </Text>
                </View>
              </View>
            </View>
          </ScrollView>

          {/* Progress Dots */}
          <View className="mt-5 flex-row items-center justify-center gap-1.5">
            {POST_SIGNUP_TOUR_STEPS.map((s, idx) => (
              <Pressable
                key={s.id}
                onPress={() => {
                  haptics.selection();
                  setIndex(idx);
                }}
                hitSlop={6}
                className={cn(
                  "h-1.5 rounded-full",
                  idx === index ? "w-6 bg-primary" : "w-1.5 bg-muted",
                )}
              />
            ))}
          </View>

          {/* Footer Navigation */}
          <View className="mt-5 flex-row gap-3">
            {index > 0 ? (
              <Button
                title="Voltar"
                variant="outline"
                size="md"
                onPress={handlePrev}
                className="flex-1"
              />
            ) : null}
            <Button
              title={isLast ? "Começar a usar" : "Próximo"}
              variant="primary"
              size="md"
              onPress={handleNext}
              className="flex-1"
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}
