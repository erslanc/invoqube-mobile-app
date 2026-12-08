import * as ImagePicker from 'expo-image-picker';
import { Tabs } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Alert, Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { Button, Card, ErrorText, Field, Info, Loading, Screen, colors } from '@/components/ui';
import { api, errorText, getUserId, mediaUrl } from '@/lib/api';
import { useSession } from '@/lib/session';
import type { User } from '@/lib/types';

// Fields that POST /api/auth/edit/ accepts. Email cannot be changed.
const FIELDS = [
  'name',
  'phone',
  'description',
  'business_name',
  'vat_number',
  'registration_number',
  'address',
  'city',
  'postal_code',
  'country',
] as const;
type FormField = (typeof FIELDS)[number];
type Form = Record<FormField, string>;

const LABELS: Record<FormField, string> = {
  name: 'Full name',
  phone: 'Phone',
  description: 'Description',
  business_name: 'Business name',
  vat_number: 'VAT number',
  registration_number: 'Registration number',
  address: 'Address',
  city: 'City',
  postal_code: 'Postal code',
  country: 'Country',
};

const PERSONAL: FormField[] = ['name', 'phone', 'description'];
const BUSINESS: FormField[] = ['business_name', 'vat_number', 'registration_number', 'address', 'city', 'postal_code', 'country'];

const toForm = (user: User) => Object.fromEntries(FIELDS.map((f) => [f, user[f] ?? ''])) as Form;

export default function AccountScreen() {
  const { signOut } = useSession();
  const [user, setUser] = useState<User | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<Form | null>(null);
  const [avatar, setAvatar] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const id = await getUserId();
      if (!id) throw new Error('Session expired. Please log in again.');
      const data = await api<User>(`/api/auth/${id}/`);
      setUser(data);
      setForm(toForm(data));
      setError(null);
    } catch (e) {
      setError(errorText(e));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function pickAvatar() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });
    if (!result.canceled) setAvatar(result.assets[0]);
  }

  function cancel() {
    if (user) setForm(toForm(user));
    setAvatar(null);
    setEditing(false);
  }

  async function save() {
    if (!form) return;
    setSaving(true);
    try {
      const body = new FormData();
      for (const field of FIELDS) body.append(field, form[field]);
      if (avatar) {
        // React Native's FormData takes a { uri, name, type } object for files.
        body.append('avatar', {
          uri: avatar.uri,
          name: avatar.fileName ?? 'avatar.jpg',
          type: avatar.mimeType ?? 'image/jpeg',
        } as unknown as Blob);
      }
      const updated = await api<User>('/api/auth/edit/', { method: 'POST', body });
      setUser(updated);
      setForm(toForm(updated));
      setAvatar(null);
      setEditing(false);
    } catch (e) {
      Alert.alert('Could not update profile', errorText(e));
    } finally {
      setSaving(false);
    }
  }

  if (!user || !form) {
    return <Screen onRefresh={load}>{error ? <ErrorText>{error}</ErrorText> : <Loading />}</Screen>;
  }

  const avatarUri = avatar?.uri ?? (user.avatar_url ? mediaUrl(user.avatar_url) : null);
  const section = (fields: FormField[]) =>
    fields.map((field) =>
      editing ? (
        <Field
          key={field}
          label={LABELS[field]}
          value={form[field]}
          onChangeText={(value) => setForm({ ...form, [field]: value })}
          multiline={field === 'description' || field === 'address'}
          keyboardType={field === 'phone' ? 'phone-pad' : 'default'}
        />
      ) : (
        <Info key={field} label={LABELS[field]} value={user[field]} />
      ),
    );

  return (
    <>
      <Tabs.Screen
        options={{
          headerRight: () => (
            <Pressable
              hitSlop={8}
              style={styles.headerButton}
              onPress={editing ? cancel : () => setEditing(true)}
              accessibilityRole="button"
            >
              <Text style={styles.headerButtonText}>{editing ? 'Cancel' : 'Edit'}</Text>
            </Pressable>
          ),
        }}
      />
      <Screen>
        <View style={styles.profile}>
          {avatarUri ? (
            <Image source={{ uri: avatarUri }} style={styles.avatar} accessibilityLabel="Profile picture" />
          ) : (
            <View style={[styles.avatar, styles.initials]}>
              <Text style={styles.initialsText}>{(user.name || user.email).charAt(0).toUpperCase()}</Text>
            </View>
          )}
          {editing && <Button title="Change photo" variant="secondary" onPress={pickAvatar} />}
          <Text style={styles.email}>{user.email}</Text>
        </View>

        <Card title="Personal information">{section(PERSONAL)}</Card>
        <Card title="Business details">{section(BUSINESS)}</Card>

        {editing ? (
          <Button title="Save changes" onPress={save} busy={saving} />
        ) : (
          <Button title="Log out" variant="danger" onPress={signOut} />
        )}
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  profile: { alignItems: 'center', gap: 12 },
  avatar: { width: 112, height: 112, borderRadius: 56, backgroundColor: '#e5e7eb' },
  initials: { alignItems: 'center', justifyContent: 'center' },
  initialsText: { fontSize: 40, fontWeight: '700', color: colors.muted },
  email: { color: colors.muted, fontSize: 15 },
  headerButton: { paddingHorizontal: 16 },
  headerButtonText: { color: colors.accent, fontSize: 16, fontWeight: '600' },
});
