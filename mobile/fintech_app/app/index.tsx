import React from "react";
import { Redirect } from "expo-router";
import { useAuth } from "@/presentation/providers/AuthProvider";

export default function IndexRoute() {
  const { isAuthenticated } = useAuth();
  return <Redirect href={isAuthenticated ? "/(tabs)" : "/(auth)/login"} />;
}
