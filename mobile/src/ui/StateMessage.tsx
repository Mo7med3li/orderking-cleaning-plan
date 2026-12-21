import { StyleSheet, Text, View } from "react-native";
import { authColors, colors } from "../theme/tokens";
import { AppButton } from "./AppButton";

type Props = {
  title: string;
  message: string;
  tone?: "neutral" | "error";
  actionLabel?: string;
  onAction?: () => void;
};

/** Shared layout for empty lists, filters with no matches, and load errors. */
export function StateMessage({ title, message, tone = "neutral", actionLabel, onAction }: Props) {
  const isError = tone === "error";

  return (
    <View
      style={styles.container}
      accessibilityRole={isError ? "alert" : undefined}
      accessibilityLiveRegion="polite"
    >
      <View style={[styles.icon, isError ? styles.iconError : styles.iconNeutral]}>
        <Text style={[styles.iconText, isError ? styles.iconTextError : styles.iconTextNeutral]}>
          {isError ? "!" : "—"}
        </Text>
      </View>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.message}>{message}</Text>
      {actionLabel && onAction ? (
        <View style={styles.action}>
          <AppButton label={actionLabel} variant={isError ? "primary" : "secondary"} onPress={onAction} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    paddingHorizontal: 24,
    paddingVertical: 36,
  },
  icon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  iconNeutral: {
    backgroundColor: authColors.blueSoft,
  },
  iconError: {
    backgroundColor: authColors.dangerSoft,
  },
  iconText: {
    fontSize: 22,
    fontWeight: "800",
  },
  iconTextNeutral: {
    color: authColors.blue,
  },
  iconTextError: {
    color: colors.danger,
  },
  title: {
    fontSize: 18,
    fontWeight: "700",
    color: colors.ink,
    textAlign: "center",
  },
  message: {
    marginTop: 6,
    fontSize: 14,
    lineHeight: 20,
    color: colors.muted,
    textAlign: "center",
  },
  action: {
    marginTop: 18,
    alignSelf: "stretch",
    maxWidth: 280,
    width: "100%",
  },
});
