import React from "react";
import { View } from "react-native";
import { cn } from "../../../core/utils/cn";

export function Divider({ className }: { className?: string }) {
  return <View className={cn("h-px w-full bg-border", className)} />;
}
