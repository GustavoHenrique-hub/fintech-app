import * as Haptics from "expo-haptics";
import { Platform } from "react-native";

const isHapticsSupported = Platform.OS === "ios" || Platform.OS === "android";

export const haptics = {
  selection(): void {
    if (!isHapticsSupported) return;
    Haptics.selectionAsync().catch(() => {});
  },
  light(): void {
    if (!isHapticsSupported) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  },
  medium(): void {
    if (!isHapticsSupported) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
  },
  success(): void {
    if (!isHapticsSupported) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  },
  warning(): void {
    if (!isHapticsSupported) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
  },
  error(): void {
    if (!isHapticsSupported) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
  },
};
