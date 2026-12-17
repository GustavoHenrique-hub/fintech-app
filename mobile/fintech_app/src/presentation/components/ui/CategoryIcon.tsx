import React from "react";
import { View } from "react-native";
import {
  Briefcase,
  Bus,
  Car,
  Coffee,
  Film,
  Fuel,
  Heart,
  Home,
  Laptop,
  MoreHorizontal,
  Pill,
  Pizza,
  Plane,
  Shield,
  ShoppingBag,
  ShoppingCart,
  Tag,
  Target,
  TrendingUp,
  Utensils,
  Wifi,
  Zap,
} from "lucide-react-native";
import { cn } from "../../../core/utils/cn";

export interface CategoryIconProps {
  iconKey?: string | null;
  colorHex?: string | null;
  size?: number;
  containerSize?: "sm" | "md" | "lg";
  className?: string;
}

const BOX_SIZE = {
  sm: "h-8 w-8 rounded-xl",
  md: "h-10 w-10 rounded-2xl",
  lg: "h-12 w-12 rounded-2xl",
};

export function CategoryIcon({
  iconKey,
  colorHex = "#5B3CD7",
  size = 18,
  containerSize = "md",
  className,
}: CategoryIconProps) {
  const tint = colorHex || "#5B3CD7";
  const key = (iconKey ?? "").toLowerCase();

  const renderGlyph = () => {
    switch (key) {
      case "utensils":
        return <Utensils size={size} color={tint} />;
      case "shopping_cart":
        return <ShoppingCart size={size} color={tint} />;
      case "shopping_bag":
        return <ShoppingBag size={size} color={tint} />;
      case "pizza":
        return <Pizza size={size} color={tint} />;
      case "coffee":
        return <Coffee size={size} color={tint} />;
      case "car":
        return <Car size={size} color={tint} />;
      case "fuel":
        return <Fuel size={size} color={tint} />;
      case "bus":
        return <Bus size={size} color={tint} />;
      case "plane":
        return <Plane size={size} color={tint} />;
      case "home":
        return <Home size={size} color={tint} />;
      case "zap":
        return <Zap size={size} color={tint} />;
      case "heart":
        return <Heart size={size} color={tint} />;
      case "pill":
        return <Pill size={size} color={tint} />;
      case "film":
        return <Film size={size} color={tint} />;
      case "wifi":
        return <Wifi size={size} color={tint} />;
      case "briefcase":
        return <Briefcase size={size} color={tint} />;
      case "trending_up":
        return <TrendingUp size={size} color={tint} />;
      case "target":
        return <Target size={size} color={tint} />;
      case "shield":
        return <Shield size={size} color={tint} />;
      case "laptop":
        return <Laptop size={size} color={tint} />;
      case "more":
        return <MoreHorizontal size={size} color={tint} />;
      default:
        return <Tag size={size} color={tint} />;
    }
  };

  return (
    <View
      style={{ backgroundColor: `${tint}1A` }}
      className={cn("items-center justify-center", BOX_SIZE[containerSize], className)}
    >
      {renderGlyph()}
    </View>
  );
}
