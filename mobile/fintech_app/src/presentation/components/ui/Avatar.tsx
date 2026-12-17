import React from "react";
import { Text, View } from "react-native";
import { cn } from "../../../core/utils/cn";

export interface AvatarProps {
  name: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const SIZE_MAP = {
  sm: { box: "h-9 w-9", text: "text-[13px]" },
  md: { box: "h-12 w-12", text: "text-[16px]" },
  lg: { box: "h-16 w-16", text: "text-[22px]" },
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "FS";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ""}${parts[parts.length - 1]![0] ?? ""}`.toUpperCase();
}

export function Avatar({ name, size = "md", className }: AvatarProps) {
  return (
    <View
      className={cn(
        "items-center justify-center rounded-full bg-primary",
        SIZE_MAP[size].box,
        className,
      )}
    >
      <Text className={cn("font-bold text-white", SIZE_MAP[size].text)}>{getInitials(name)}</Text>
    </View>
  );
}
