import type { BottomTabBarProps } from 'expo-router/tabs';

import { FloatingPillBar, type PillBarItem } from './floating-pill-bar';

type RouterPillBarProps = BottomTabBarProps & { items: readonly PillBarItem[] };

/** Adapts Expo Router `Tabs` state to the router-agnostic FloatingPillBar. */
export function RouterPillBar({ state, navigation, items }: RouterPillBarProps) {
  const activeKey = state.routes[state.index]?.name ?? '';

  const handleSelect = (key: string) => {
    const route = state.routes.find((candidate) => candidate.name === key);
    if (!route) return;
    const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
    if (key !== activeKey && !event.defaultPrevented) {
      navigation.navigate(route.name, route.params);
    }
  };

  const handleLongSelect = (key: string) => {
    const route = state.routes.find((candidate) => candidate.name === key);
    if (route) navigation.emit({ type: 'tabLongPress', target: route.key });
  };

  return (
    <FloatingPillBar
      items={items}
      activeKey={activeKey}
      onSelect={handleSelect}
      onLongSelect={handleLongSelect}
    />
  );
}
