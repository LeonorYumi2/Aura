import { AuraText } from './aura-text';
import { Screen } from './screen';
import { Surface } from './surface';

export type PendingScreenProps = {
  eyebrow: string;
  title: string;
  description: string;
  withTabBar?: boolean;
};

/**
 * Honest placeholder for routes whose feature belongs to a later phase.
 * Shows no fake data.
 */
export function PendingScreen({ eyebrow, title, description, withTabBar = true }: PendingScreenProps) {
  return (
    <Screen withTabBar={withTabBar}>
      <AuraText variant="overline" tone="accent" style={{ marginTop: 32 }}>
        {eyebrow}
      </AuraText>
      <AuraText variant="headline" accessibilityRole="header" style={{ marginTop: 8 }}>
        {title}
      </AuraText>
      <Surface tone="base" style={{ marginTop: 24 }}>
        <AuraText tone="secondary">{description}</AuraText>
      </Surface>
    </Screen>
  );
}
