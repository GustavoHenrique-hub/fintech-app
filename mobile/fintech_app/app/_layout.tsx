import "../global.css";
import React, { useEffect } from "react";
import { ActivityIndicator, LogBox, View } from "react-native";
import { Stack, usePathname, useRouter, useSegments } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  Inter_800ExtraBold,
  useFonts,
} from "@expo-google-fonts/inter";
import { setCurrentScreen } from "@/core/logger/logger";
import { AppProviders } from "@/presentation/providers/AppProviders";
import { useAuth } from "@/presentation/providers/AuthProvider";
import { useTheme } from "@/presentation/providers/ThemeProvider";

// O react-native-css-interop (NativeWind v4) registra remapProps em ImageBackground
// na inicialização, disparando este aviso externo no React Native 0.88.
LogBox.ignoreLogs(["ImageBackground is deprecated"]);

SplashScreen.preventAutoHideAsync().catch(() => {});

function RootNavigator() {
  const { isReady, isAuthenticated } = useAuth();
  const { colors } = useTheme();
  const pathname = usePathname();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (pathname) {
      setCurrentScreen(pathname);
    }
  }, [pathname]);

  useEffect(() => {
    if (!isReady) return;
    const inAuthGroup = segments[0] === "(auth)";
    if (!isAuthenticated && !inAuthGroup) {
      router.replace("/(auth)/login");
    } else if (isAuthenticated && inAuthGroup) {
      router.replace("/(tabs)");
    }
  }, [isReady, isAuthenticated, segments, router]);

  if (!isReady) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: "slide_from_right",
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="(auth)" options={{ animation: "fade" }} />
      <Stack.Screen name="(tabs)" options={{ animation: "fade" }} />
      <Stack.Screen
        name="novo-lancamento"
        options={{ presentation: "modal", animation: "slide_from_bottom" }}
      />
      <Stack.Screen name="extratos" />
      <Stack.Screen name="caixinhas" />
      <Stack.Screen name="metas" />
      <Stack.Screen name="notificacoes" />
    </Stack>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    Inter_800ExtraBold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <AppProviders>
      <RootNavigator />
    </AppProviders>
  );
}
