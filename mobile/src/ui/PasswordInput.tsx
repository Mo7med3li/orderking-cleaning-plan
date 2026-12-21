import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from "react-native";
import { authColors, colors } from "../theme/tokens";
import { authFormStyles as styles } from "./AuthShell";

type Props = Pick<
  TextInputProps,
  "value" | "onChangeText" | "editable" | "autoComplete" | "textContentType" | "onSubmitEditing" | "placeholder"
>;

/** Password field with a Show / Hide control and a highlighted border while focused. */
export function PasswordInput({ placeholder = "Password", ...props }: Props) {
  const [visible, setVisible] = useState(false);
  const [focused, setFocused] = useState(false);

  return (
    <View style={local.wrapper}>
      <TextInput
        {...props}
        style={[styles.input, local.input, focused && styles.inputFocused]}
        secureTextEntry={!visible}
        autoCapitalize="none"
        autoCorrect={false}
        placeholder={placeholder}
        placeholderTextColor={colors.muted}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
      />
      <Pressable
        onPress={() => setVisible((current) => !current)}
        accessibilityRole="button"
        accessibilityLabel={visible ? "Hide password" : "Show password"}
        hitSlop={8}
        style={local.toggle}
      >
        <Text style={local.toggleText}>{visible ? "Hide" : "Show"}</Text>
      </Pressable>
    </View>
  );
}

const local = StyleSheet.create({
  wrapper: {
    justifyContent: "center",
  },
  input: {
    paddingRight: 64,
  },
  toggle: {
    position: "absolute",
    right: 12,
    paddingVertical: 6,
    paddingHorizontal: 4,
  },
  toggleText: {
    fontSize: 14,
    fontWeight: "700",
    color: authColors.blue,
  },
});
