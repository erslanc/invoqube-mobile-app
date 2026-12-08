import { Tabs } from 'expo-router';
import type { ColorValue } from 'react-native';
import { SymbolView, type AndroidSymbol, type SFSymbol } from 'expo-symbols';

import { colors } from '@/components/ui';

// SF Symbols on iOS, Material Symbols on Android.
function icon(ios: SFSymbol, android: AndroidSymbol) {
  return ({ color, size }: { color: ColorValue; size: number }) => (
    <SymbolView name={{ ios, android }} tintColor={color} size={size} />
  );
}

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: '#fff' },
        tabBarActiveTintColor: colors.accent,
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Home', tabBarIcon: icon('house.fill', 'home') }} />
      <Tabs.Screen name="invoices" options={{ title: 'Invoices', tabBarIcon: icon('doc.text.fill', 'description') }} />
      <Tabs.Screen name="analytics" options={{ title: 'Analytics', tabBarIcon: icon('chart.bar.fill', 'bar_chart') }} />
      <Tabs.Screen name="schedule" options={{ title: 'Schedule', tabBarIcon: icon('calendar', 'calendar_month') }} />
      <Tabs.Screen name="account" options={{ title: 'Account', tabBarIcon: icon('person.crop.circle.fill', 'person') }} />
    </Tabs>
  );
}
