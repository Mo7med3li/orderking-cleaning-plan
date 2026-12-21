import type { ReactNode } from "react";
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { authColors, colors } from "../theme/tokens";

type Props = {
  children: ReactNode;
};

/** Signed-out layout: a navy header with the app icon, and a white form sheet overlapping it. */
export function AuthShell({ children }: Props) {
  const insets = useSafeAreaInsets();

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={[styles.container, { paddingBottom: insets.bottom + 24 }]}
        keyboardShouldPersistTaps="handled"
        bounces={false}
      >
        <View style={[styles.header, { paddingTop: insets.top + 36 }]}>
          <View style={styles.circleLarge} />
          <View style={styles.circleSmall} />
          <View style={styles.headerContent}>
            <View style={styles.iconFrame}>
              <Image
                source={require("../../assets/icon.png")}
                style={styles.icon}
                accessibilityLabel="Cleaning Plan icon"
              />
            </View>
            <Text style={styles.brand}>Cleaning Plan</Text>
            <Text style={styles.tagline}>OrderKing · Proof of every clean</Text>
          </View>
        </View>

        <View style={styles.sheetWrap}>
          <View style={styles.sheet}>{children}</View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

export function FormMessage({ kind, message }: { kind: "error" | "success"; message: string }) {
  return (
    <View
      style={[styles.message, kind === "error" ? styles.messageError : styles.messageSuccess]}
      accessibilityRole={kind === "error" ? "alert" : undefined}
      accessibilityLiveRegion="polite"
    >
      <Text style={[styles.messageText, kind === "error" ? styles.errorText : styles.successText]}>
        {message}
      </Text>
    </View>
  );
}

export const authFormStyles = StyleSheet.create({
  title: {
    fontSize: 24,
    fontWeight: "700",
    color: colors.ink,
  },
  hint: {
    marginTop: 6,
    marginBottom: 22,
    fontSize: 14,
    lineHeight: 20,
    color: colors.muted,
  },
  label: {
    marginBottom: 6,
    fontSize: 13,
    fontWeight: "600",
    color: colors.ink,
  },
  input: {
    borderWidth: 1,
    borderColor: authColors.fieldBorder,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 16,
    color: colors.ink,
    backgroundColor: authColors.field,
  },
  inputFocused: {
    borderColor: authColors.blue,
    backgroundColor: colors.surfaceRaised,
  },
  field: {
    marginBottom: 16,
  },
  labelRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  inlineLink: {
    marginBottom: 6,
    fontSize: 13,
    fontWeight: "600",
    color: authColors.blue,
  },
  links: {
    marginTop: 20,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: colors.line,
    alignItems: "center",
    gap: 6,
  },
  linkText: {
    fontSize: 14,
    color: colors.muted,
  },
  link: {
    fontSize: 14,
    fontWeight: "700",
    color: authColors.blue,
  },
});

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: authColors.page,
  },
  container: {
    flexGrow: 1,
  },
  header: {
    backgroundColor: authColors.navy,
    paddingBottom: 64,
    paddingHorizontal: 24,
    overflow: "hidden",
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  circleLarge: {
    position: "absolute",
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: authColors.navySoft,
    top: -110,
    right: -80,
  },
  circleSmall: {
    position: "absolute",
    width: 140,
    height: 140,
    borderRadius: 70,
    borderWidth: 1,
    borderColor: "rgba(219, 231, 246, 0.18)",
    bottom: -50,
    left: -30,
  },
  headerContent: {
    width: "100%",
    maxWidth: 440,
    alignSelf: "center",
  },
  iconFrame: {
    width: 56,
    height: 56,
    borderRadius: 16,
    overflow: "hidden",
    backgroundColor: "#ffffff",
    marginBottom: 16,
  },
  icon: {
    width: 56,
    height: 56,
  },
  brand: {
    fontSize: 30,
    fontWeight: "800",
    color: "#ffffff",
  },
  tagline: {
    marginTop: 6,
    fontSize: 15,
    color: authColors.headerText,
  },
  sheetWrap: {
    marginTop: -40,
    paddingHorizontal: 20,
  },
  sheet: {
    width: "100%",
    maxWidth: 440,
    alignSelf: "center",
    backgroundColor: colors.surfaceRaised,
    borderRadius: 20,
    padding: 22,
    shadowColor: "#0b1f3a",
    shadowOpacity: 0.12,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 4,
  },
  message: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 16,
  },
  messageError: {
    backgroundColor: authColors.dangerSoft,
    borderColor: authColors.dangerBorder,
  },
  messageSuccess: {
    backgroundColor: authColors.successSoft,
    borderColor: authColors.successBorder,
  },
  messageText: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "500",
  },
  errorText: {
    color: colors.danger,
  },
  successText: {
    color: colors.success,
  },
});
