import { useState } from "react";
import { Text, TextInput, View } from "react-native";
import { useAuth } from "../context/auth-context";
import { colors } from "../theme/tokens";
import { AppButton } from "../ui/AppButton";
import { AuthShell, FormMessage, authFormStyles as styles } from "../ui/AuthShell";
import { PasswordInput } from "../ui/PasswordInput";
import { formError } from "./login-screen";

type Props = {
  onBackToLogin: () => void;
};

export function RegisterScreen({ onBackToLogin }: Props) {
  const { register } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [focused, setFocused] = useState<"name" | "email" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit() {
    if (submitting) return;
    setError(null);
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    if (trimmedName.length < 2) {
      setError("Name must be at least 2 characters.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError("Enter a valid email.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    setSubmitting(true);
    try {
      await register(trimmedName, trimmedEmail, password);
    } catch (err) {
      setError(formError(err, "Could not create account"));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthShell>
      <Text style={styles.title}>Create your account</Text>
      <Text style={styles.hint}>New accounts join as cleaning staff.</Text>

      <View style={styles.field}>
        <Text style={styles.label}>Full name</Text>
        <TextInput
          style={[styles.input, focused === "name" && styles.inputFocused]}
          autoCapitalize="words"
          autoComplete="name"
          placeholder="Full name"
          value={name}
          onChangeText={setName}
          editable={!submitting}
          placeholderTextColor={colors.muted}
          onFocus={() => setFocused("name")}
          onBlur={() => setFocused(null)}
        />
      </View>

      <View style={styles.field}>
        <Text style={styles.label}>Email</Text>
        <TextInput
          style={[styles.input, focused === "email" && styles.inputFocused]}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          onChangeText={setEmail}
          editable={!submitting}
          placeholderTextColor={colors.muted}
          onFocus={() => setFocused("email")}
          onBlur={() => setFocused(null)}
        />
      </View>

      <View style={styles.field}>
        <View style={styles.labelRow}>
          <Text style={styles.label}>Password</Text>
          <Text style={[styles.inlineLink, { color: colors.muted, fontWeight: "500" }]}>At least 8 characters</Text>
        </View>
        <PasswordInput
          autoComplete="new-password"
          placeholder="Create a password"
          value={password}
          onChangeText={setPassword}
          editable={!submitting}
          onSubmitEditing={() => void onSubmit()}
        />
      </View>

      {error ? <FormMessage kind="error" message={error} /> : null}

      <AppButton
        label="Create account"
        onPress={() => void onSubmit()}
        loading={submitting}
        disabled={submitting}
      />

      <View style={styles.links}>
        <Text style={styles.linkText}>
          Already have an account?{" "}
          <Text
            style={styles.link}
            onPress={submitting ? undefined : onBackToLogin}
            accessibilityRole="link"
          >
            Sign in
          </Text>
        </Text>
      </View>
    </AuthShell>
  );
}
