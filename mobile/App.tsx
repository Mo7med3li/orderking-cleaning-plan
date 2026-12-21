import { NavigationContainer } from "@react-navigation/native";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AuthProvider, useAuth } from "./src/context/auth-context";
import { QueryProvider } from "./src/providers/query-provider";
import { ScanSyncProvider } from "./src/context/scan-sync-context";
import { RootTabs } from "./src/navigation/root-tabs";
import { ForgotPasswordScreen } from "./src/screens/forgot-password-screen";
import { LoginScreen } from "./src/screens/login-screen";
import { RegisterScreen } from "./src/screens/register-screen";
import { colors } from "./src/theme/tokens";
import { AppButton } from "./src/ui/AppButton";

type AuthView = "login" | "register" | "forgot";

function Root() {
  const { token, isBootstrapping, bootstrapError, retryBootstrap, logout } = useAuth();
  const [authView, setAuthView] = useState<AuthView>("login");

  useEffect(() => {
    if (token) {
      setAuthView("login");
    }
  }, [token]);

  if (isBootstrapping) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.accent} />
      </View>
    );
  }

  if (bootstrapError && !token) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorTitle}>Could not check your session</Text>
        <Text style={styles.errorMessage}>{bootstrapError}</Text>
        <View style={styles.actions}>
          <AppButton label="Retry" onPress={retryBootstrap} />
          <AppButton label="Sign in again" variant="secondary" onPress={() => void logout()} />
        </View>
      </View>
    );
  }

  if (!token) {
    if (authView === "register") {
      return <RegisterScreen onBackToLogin={() => setAuthView("login")} />;
    }
    if (authView === "forgot") {
      return <ForgotPasswordScreen onBackToLogin={() => setAuthView("login")} />;
    }
    return (
      <LoginScreen
        onRegister={() => setAuthView("register")}
        onForgotPassword={() => setAuthView("forgot")}
      />
    );
  }

  return (
    <ScanSyncProvider>
      <NavigationContainer>
        <RootTabs />
      </NavigationContainer>
    </ScanSyncProvider>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <QueryProvider>
        <AuthProvider>
          <Root />
          <StatusBar style="auto" />
        </AuthProvider>
      </QueryProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    backgroundColor: colors.surface,
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: colors.ink,
    textAlign: "center",
  },
  errorMessage: {
    marginTop: 8,
    fontSize: 15,
    color: colors.muted,
    textAlign: "center",
  },
  actions: {
    marginTop: 24,
    alignSelf: "stretch",
    maxWidth: 360,
    width: "100%",
    gap: 12,
  },
});
