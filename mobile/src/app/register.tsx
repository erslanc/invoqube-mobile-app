import { Link } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';

import { Button, ErrorText, Field, Screen, colors } from '@/components/ui';
import { errorText } from '@/lib/api';
import { useSession } from '@/lib/session';

const MIN_PASSWORD = 6;

export default function RegisterScreen() {
  const { signUp } = useSession();
  const [form, setForm] = useState({
    name: '',
    email: '',
    business_name: '',
    phone: '',
    password1: '',
    password2: '',
  });
  const [terms, setTerms] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const set = (field: keyof typeof form) => (value: string) => setForm({ ...form, [field]: value });

  async function submit() {
    if (!form.name.trim() || !form.email.trim()) return setError('Enter your name and email.');
    if (form.password1.length < MIN_PASSWORD) return setError(`Password must be at least ${MIN_PASSWORD} characters long.`);
    if (form.password1 !== form.password2) return setError('Passwords do not match.');
    if (!terms) return setError('Accept the Terms of Service and Privacy Policy.');

    setBusy(true);
    setError(null);
    try {
      // Registration returns a JWT pair, so the user is signed in straight away.
      await signUp({ ...form, name: form.name.trim(), email: form.email.trim() });
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Text style={styles.subtitle}>Start managing your invoices today</Text>
      <Field label="Name" value={form.name} onChangeText={set('name')} placeholder="Your full name" autoComplete="name" />
      <Field
        label="Email address"
        value={form.email}
        onChangeText={set('email')}
        placeholder="your.email@example.com"
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
      />
      <Field label="Business name (optional)" value={form.business_name} onChangeText={set('business_name')} />
      <Field label="Phone (optional)" value={form.phone} onChangeText={set('phone')} keyboardType="phone-pad" autoComplete="tel" />
      <Field
        label="Password"
        value={form.password1}
        onChangeText={set('password1')}
        placeholder={`At least ${MIN_PASSWORD} characters`}
        secureTextEntry
        autoComplete="new-password"
      />
      <Field
        label="Confirm password"
        value={form.password2}
        onChangeText={set('password2')}
        placeholder="Re-enter your password"
        secureTextEntry
        autoComplete="new-password"
      />
      <View style={styles.terms}>
        <Switch value={terms} onValueChange={setTerms} accessibilityLabel="Accept the Terms of Service and Privacy Policy" />
        <Text style={styles.termsText}>I agree to the Terms of Service and Privacy Policy</Text>
      </View>
      {error && <ErrorText>{error}</ErrorText>}
      <Button title="Create account" onPress={submit} busy={busy} />
      <Text style={styles.footer}>
        Already have an account?{' '}
        <Link href="/login" style={styles.link}>
          Sign in
        </Link>
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  subtitle: { fontSize: 16, color: colors.muted },
  terms: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  termsText: { flex: 1, color: colors.text },
  footer: { textAlign: 'center', color: colors.muted },
  link: { color: colors.accent, fontWeight: '600' },
});
