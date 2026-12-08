import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';

export const colors = {
  text: '#111827',
  muted: '#6b7280',
  border: '#e5e7eb',
  primary: '#111827',
  accent: '#2563eb',
  danger: '#dc2626',
  card: '#fff',
};

// Scrollable screen body. Pass onRefresh to enable pull-to-refresh.
export function Screen({
  children,
  refreshing = false,
  onRefresh,
}: {
  children: ReactNode;
  refreshing?: boolean;
  onRefresh?: () => void;
}) {
  return (
    <ScrollView
      contentContainerStyle={styles.screen}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
      refreshControl={
        onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} /> : undefined
      }
    >
      {children}
    </ScrollView>
  );
}

export function Card({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <View style={styles.card}>
      {title && <Text style={styles.cardTitle}>{title}</Text>}
      {children}
    </View>
  );
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  disabled = false,
  busy = false,
}: {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger';
  disabled?: boolean;
  busy?: boolean;
}) {
  const textColor = variant === 'primary' ? '#fff' : variant === 'danger' ? colors.danger : colors.text;
  return (
    <Pressable
      accessibilityRole="button"
      style={[styles.button, styles[variant], (disabled || busy) && styles.disabled]}
      onPress={onPress}
      disabled={disabled || busy}
    >
      {busy ? (
        <ActivityIndicator color={textColor} />
      ) : (
        <Text style={[styles.buttonText, { color: textColor }]}>{title}</Text>
      )}
    </Pressable>
  );
}

export function Field({ label, style, ...input }: TextInputProps & { label: string }) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor="#9ca3af"
        style={[styles.input, input.multiline && styles.multiline, style]}
        {...input}
      />
    </View>
  );
}

// Read-only label and value, the counterpart of Field.
export function Info({ label, value }: { label: string; value?: string | null }) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <Text style={value ? styles.value : styles.placeholder}>{value || 'Not provided'}</Text>
    </View>
  );
}

export function StatCard({
  title,
  value,
  subtitle,
  color,
  onPress,
}: {
  title: string;
  value: string | number;
  subtitle?: string;
  color: string;
  onPress?: () => void;
}) {
  return (
    <Pressable
      style={[styles.stat, { borderLeftColor: color }]}
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
    >
      <Text style={styles.muted}>{title}</Text>
      <Text style={[styles.statValue, { color }]}>{value}</Text>
      {subtitle && <Text style={styles.muted}>{subtitle}</Text>}
    </Pressable>
  );
}

// Horizontal bar for simple charts; fraction is 0..1.
export function Bar({ fraction, color }: { fraction: number; color: string }) {
  return (
    <View style={styles.barTrack}>
      <View style={[styles.barFill, { width: `${Math.round(fraction * 100)}%`, backgroundColor: color }]} />
    </View>
  );
}

export function ErrorText({ children }: { children: ReactNode }) {
  return <Text style={styles.error}>{children}</Text>;
}

export function Loading() {
  return <ActivityIndicator style={styles.loading} />;
}

const styles = StyleSheet.create({
  screen: { padding: 16, gap: 16 },
  card: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    gap: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardTitle: { fontWeight: '600', fontSize: 16, color: colors.text },
  button: { borderRadius: 8, padding: 14, alignItems: 'center', borderWidth: 1 },
  primary: { backgroundColor: colors.primary, borderColor: colors.primary },
  secondary: { backgroundColor: '#fff', borderColor: colors.primary },
  danger: { backgroundColor: '#fff', borderColor: colors.danger },
  disabled: { opacity: 0.6 },
  buttonText: { fontSize: 16, fontWeight: '600' },
  field: { gap: 4 },
  label: { fontSize: 13, fontWeight: '500', color: colors.muted },
  input: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: colors.text,
    backgroundColor: '#fff',
  },
  multiline: { minHeight: 80, textAlignVertical: 'top' },
  value: { fontSize: 16, color: colors.text },
  placeholder: { fontSize: 16, color: '#9ca3af' },
  stat: {
    flexGrow: 1,
    flexBasis: '45%',
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 14,
    gap: 2,
    borderWidth: 1,
    borderColor: colors.border,
    borderLeftWidth: 4,
  },
  statValue: { fontSize: 22, fontWeight: '700' },
  muted: { color: colors.muted },
  barTrack: { height: 8, borderRadius: 4, backgroundColor: '#f3f4f6', overflow: 'hidden' },
  barFill: { height: 8, borderRadius: 4 },
  error: { color: colors.danger },
  loading: { marginTop: 48 },
});
