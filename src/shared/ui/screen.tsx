import type { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, spacing } from '@/shared/theme';

import { usePillBarInset } from './floating-pill-bar';

export type ScreenProps = {
  children: ReactNode;
  /** Wrap content in a ScrollView. */
  scroll?: boolean;
  /** Reserve bottom space for the Floating Pill Bar. */
  withTabBar?: boolean;
  backgroundColor?: string;
};

/** Root container for every screen: safe areas, background and tab bar spacing. */
export function Screen({
  children,
  scroll = false,
  withTabBar = false,
  backgroundColor = colors.background,
}: ScreenProps) {
  const tabBarInset = usePillBarInset();
  const paddingBottom = withTabBar ? tabBarInset : spacing.xl;
  const contentStyle = { flexGrow: 1, paddingHorizontal: spacing.xl, paddingBottom };

  return (
    <SafeAreaView
      edges={withTabBar ? ['top', 'left', 'right'] : ['top', 'left', 'right', 'bottom']}
      style={{ flex: 1, backgroundColor }}>
      {scroll ? (
        <ScrollView contentContainerStyle={contentStyle} showsVerticalScrollIndicator={false}>
          {children}
        </ScrollView>
      ) : (
        <View style={[contentStyle, { flex: 1 }]}>{children}</View>
      )}
    </SafeAreaView>
  );
}
