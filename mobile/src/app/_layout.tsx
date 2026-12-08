import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, View } from 'react-native';

import { SessionProvider, useSession } from '@/lib/session';

function RootStack() {
  const { loading, signedIn } = useSession();

  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator />
      </View>
    );
  }

  return (
    // An opaque header keeps screen content below it. Without a background colour,
    // iOS 26 draws a translucent glass header and content scrolls underneath it.
    <Stack screenOptions={{ headerStyle: { backgroundColor: '#fff' }, headerBackButtonDisplayMode: 'minimal' }}>
      <Stack.Protected guard={signedIn}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="invoices/new" options={{ title: 'New invoice' }} />
        <Stack.Screen name="invoices/[id]/index" options={{ title: 'Invoice' }} />
        <Stack.Screen name="invoices/[id]/edit" options={{ title: 'Edit invoice' }} />
        <Stack.Screen name="appointments/new" options={{ title: 'New appointment' }} />
        <Stack.Screen name="appointments/[id]" options={{ title: 'Appointment' }} />
      </Stack.Protected>
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="login" options={{ headerShown: false }} />
        <Stack.Screen name="register" options={{ title: 'Create account' }} />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <SessionProvider>
      <StatusBar style="dark" />
      <RootStack />
    </SessionProvider>
  );
}
