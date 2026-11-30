import type { LucideIcon } from 'lucide-react-native';
import { useState } from 'react';
import { TextInput, type TextInputProps, View } from 'react-native';

import { colors, radii, spacing, states, typography } from '@/shared/theme';

import { AuraText } from './aura-text';

export type TextFieldProps = TextInputProps & {
  label: string;
  helper?: string;
  error?: string;
  icon?: LucideIcon;
};

export function TextField({
  label,
  helper,
  error,
  icon: Icon,
  editable = true,
  onFocus,
  onBlur,
  ...rest
}: TextFieldProps) {
  const [focused, setFocused] = useState(false);
  const borderColor = error ? colors.danger : focused ? colors.focus : colors.border;
  const message = error ?? helper;

  return (
    <View className="gap-2" style={{ opacity: editable ? 1 : states.disabledOpacity }}>
      <AuraText variant="label" tone="secondary">
        {label}
      </AuraText>
      <View
        className="flex-row items-center"
        style={{
          minHeight: states.minTouchTarget + 6,
          borderRadius: radii.md,
          borderWidth: focused ? 1.5 : 1,
          borderColor,
          backgroundColor: colors.surfaceRaised,
          paddingHorizontal: spacing.lg,
          gap: spacing.md,
        }}>
        {Icon ? <Icon size={18} color={focused ? colors.accent : colors.textMuted} /> : null}
        <TextInput
          accessibilityLabel={label}
          accessibilityHint={message}
          editable={editable}
          placeholderTextColor={colors.textMuted}
          selectionColor={colors.accent}
          cursorColor={colors.accent}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          style={[typography.body, { flex: 1, color: colors.textPrimary, paddingVertical: spacing.md }]}
          {...rest}
        />
      </View>
      {message ? (
        <AuraText
          variant="caption"
          tone={error ? 'primary' : 'muted'}
          style={error ? { color: colors.danger } : undefined}
          accessibilityLiveRegion={error ? 'polite' : 'none'}>
          {message}
        </AuraText>
      ) : null}
    </View>
  );
}
