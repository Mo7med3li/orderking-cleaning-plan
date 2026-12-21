import { ActivityIndicator, Pressable, StyleSheet, Text, type ViewStyle } from "react-native";
import { authColors, colors } from "../theme/tokens";

type Variant = "primary" | "secondary" | "danger";

type Props = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  variant?: Variant;
  style?: ViewStyle;
};

export function AppButton({
  label,
  onPress,
  disabled,
  loading,
  variant = "primary",
  style,
}: Props) {
  const isDisabled = Boolean(disabled || loading);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: Boolean(loading) }}
      onPress={onPress}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.base,
        variantStyles[variant],
        pressed && !isDisabled && variant === "primary" && styles.primaryPressed,
        pressed && !isDisabled && variant !== "primary" && styles.pressed,
        isDisabled && styles.disabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={variant === "secondary" ? colors.ink : "#ffffff"} />
      ) : (
        <Text style={[styles.label, labelStyles[variant]]}>{label}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 20,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 50,
  },
  pressed: {
    opacity: 0.88,
  },
  primaryPressed: {
    backgroundColor: authColors.bluePressed,
  },
  disabled: {
    opacity: 0.45,
  },
  label: {
    fontWeight: "700",
    fontSize: 16,
  },
});

const variantStyles = StyleSheet.create({
  primary: {
    backgroundColor: authColors.blue,
  },
  secondary: {
    backgroundColor: colors.surfaceRaised,
    borderWidth: 1,
    borderColor: authColors.fieldBorder,
  },
  danger: {
    backgroundColor: colors.danger,
  },
});

const labelStyles = StyleSheet.create({
  primary: {
    color: "#ffffff",
  },
  secondary: {
    color: authColors.navy,
  },
  danger: {
    color: "#ffffff",
  },
});
