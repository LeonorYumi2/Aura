import { Tabs } from 'expo-router/tabs';

import { colors } from '@/shared/theme';

import type { PillBarItem } from './floating-pill-bar';
import { RouterPillBar } from './router-pill-bar';

type RoleTabsLayoutProps = { items: readonly PillBarItem[] };

/** Shared Expo Router `Tabs` layout rendered with the Floating Pill Bar. */
export function RoleTabsLayout({ items }: RoleTabsLayoutProps) {
  return (
    <Tabs
      tabBar={(props) => <RouterPillBar {...props} items={items} />}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: colors.background },
      }}>
      {items.map((item) => (
        <Tabs.Screen key={item.key} name={item.key} options={{ title: item.label }} />
      ))}
    </Tabs>
  );
}
