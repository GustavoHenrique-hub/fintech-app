import React from "react";
import { HelpCircle } from "lucide-react-native";
import type { ScreenGuideKey } from "../../../domain/entities";
import { useTheme } from "../../providers/ThemeProvider";
import { useTutorialStore } from "../../stores/tutorialStore";
import { IconButton } from "../ui";

export interface HelpTutorialBadgeProps {
  screenKey?: ScreenGuideKey;
  mode?: "screen" | "tour";
}

export function HelpTutorialBadge({ screenKey, mode = "screen" }: HelpTutorialBadgeProps) {
  const { colors } = useTheme();
  const reopenScreenGuide = useTutorialStore((s) => s.reopenScreenGuide);
  const openTourNow = useTutorialStore((s) => s.openTourNow);

  return (
    <IconButton
      variant="purple"
      size="sm"
      accessibilityLabel={mode === "tour" ? "Rever tour guiado" : "Abrir explicação desta tela"}
      icon={<HelpCircle size={18} color={colors.primaryFg} />}
      onPress={() => {
        if (mode === "tour" || !screenKey) {
          openTourNow();
        } else {
          reopenScreenGuide(screenKey);
        }
      }}
    />
  );
}
