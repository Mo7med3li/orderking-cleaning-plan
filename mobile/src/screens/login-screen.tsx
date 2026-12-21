import { useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { useAuth } from "../context/auth-context";
import { colors } from "../theme/tokens";
import { AppButton } from "../ui/AppButton";
import { AuthShell, FormMessage, authFormStyles as styles } from "../ui/AuthShell";
import { PasswordInput } from "../ui/PasswordInput";

type Props = {
  onRegister: () => void;
  onForgotPassword: () => void;
};

export function formError(err: unknown, fallback: string): string {
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return fallback;
}

export function LoginScreen({ onRegister, onForgotPassword }: Props) {
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [emailFocused, setEmailFocused] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit() {
    if (submitting) return;
    setError(null);
    if (!email.trim() || !password) {
      setError("Enter your email and password.");
      return;
    }
    setSubmitting(true);
    try {
      await login(email, password);
    } catch (err) {
      setError(formError(err, "Login failed"));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthShell>
      <Text style={styles.title}>Welcome back</Text>
      <Text style={styles.hint}>Sign in with your staff email to see today's rooms.</Text>

      <View style={styles.field}>
        <Text style={styles.label}>Email</Text>
        <TextInput
          style={[styles.input, emailFocused && styles.inputFocused]}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          autoComplete="email"
          textContentType="emailAddress"
          placeholder="you@example.com"
          value={email}
          onChangeText={setEmail}
          editable={!submitting}
          placeholderTextColor={colors.muted}
          onFocus={() => setEmailFocused(true)}
          onBlur={() => setEmailFocused(false)}
        />
      </View>

      <View style={styles.field}>
        <View style={styles.labelRow}>
          <Text style={styles.label}>Password</Text>
          <Pressable onPress={onForgotPassword} disabled={submitting} accessibilityRole="link" hitSlop={8}>
            <Text style={styles.inlineLink}>Forgot password?</Text>
          </Pressable>
        </View>
        <PasswordInput
          autoComplete="password"
          textContentType="password"
          placeholder="Enter your password"
          value={password}
          onChangeText={setPassword}
          editable={!submitting}
          onSubmitEditing={() => void onSubmit()}
        />
      </View>

      {error ? <FormMessage kind="error" message={error} /> : null}

      <AppButton
        label="Sign in"
        onPress={() => void onSubmit()}
        loading={submitting}
        disabled={submitting}
      />

      <View style={styles.links}>
        <Text style={styles.linkText}>
          New to Cleaning Plan?{" "}
          <Text
            style={styles.link}
            onPress={submitting ? undefined : onRegister}
            accessibilityRole="link"
          >
            Create account
          </Text>
        </Text>
      </View>
    </AuthShell>
  );
}
