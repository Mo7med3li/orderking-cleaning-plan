import { useEffect, useRef, useState } from "react";
import { Text, TextInput, View } from "react-native";
import { useAuth } from "../context/auth-context";
import { colors } from "../theme/tokens";
import { AppButton } from "../ui/AppButton";
import { AuthShell, FormMessage, authFormStyles as styles } from "../ui/AuthShell";
import { formError } from "./login-screen";

type Props = {
  onBackToLogin: () => void;
};

const COOLDOWN_SECONDS = 60;

export function ForgotPasswordScreen({ onBackToLogin }: Props) {
  const { forgotPassword } = useAuth();
  const [email, setEmail] = useState("");
  const [focused, setFocused] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [cooldownLeft, setCooldownLeft] = useState(0);
  const inFlight = useRef(false);

  const locked = submitting || cooldownLeft > 0;

  useEffect(() => {
    if (cooldownLeft <= 0) {
      return;
    }
    const id = setInterval(() => {
      setCooldownLeft((seconds) => Math.max(0, seconds - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [cooldownLeft]);

  async function onSubmit() {
    if (inFlight.current || locked) {
      return;
    }

    setError(null);
    setMessage(null);
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setError("Enter the email on your account.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError("Enter a valid email.");
      return;
    }

    inFlight.current = true;
    setSubmitting(true);
    try {
      const next = await forgotPassword(trimmedEmail);
      setMessage(`${next} Check your inbox and spam folder.`);
      setCooldownLeft(COOLDOWN_SECONDS);
    } catch (err) {
      setError(formError(err, "Could not send reset email"));
    } finally {
      inFlight.current = false;
      setSubmitting(false);
    }
  }

  return (
    <AuthShell>
      <Text style={styles.title}>Reset your password</Text>
      <Text style={styles.hint}>Enter the email on your account and we will send reset instructions.</Text>

      <View style={styles.field}>
        <Text style={styles.label}>Email</Text>
        <TextInput
          style={[styles.input, focused && styles.inputFocused]}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          onChangeText={setEmail}
          editable={!locked}
          placeholderTextColor={colors.muted}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onSubmitEditing={() => void onSubmit()}
        />
      </View>

      {error ? <FormMessage kind="error" message={error} /> : null}
      {message ? <FormMessage kind="success" message={message} /> : null}

      <AppButton
        label={cooldownLeft > 0 ? `Wait ${cooldownLeft}s` : "Send reset email"}
        onPress={() => void onSubmit()}
        loading={submitting}
        disabled={locked}
      />

      <View style={styles.links}>
        <Text style={styles.linkText}>
          Remembered your password?{" "}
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
