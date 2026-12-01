import {
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  Compass,
  MessageCircle,
  RefreshCw,
  Sparkles,
} from 'lucide-react-native';
import { Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, useReducedMotion } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  colors,
  familyAccents,
  fontFamily,
  type OlfactoryFamilyKey,
  radii,
  shadows,
  spacing,
  states,
} from '@/shared/theme';
import { AuraText, Button, usePillBarInset } from '@/shared/ui';

import {
  FamilyBadge,
  GenderTag,
  PerfumeStudioFrame,
  RoleDashboardHeader,
  ShimmerBlock,
  TactileCard,
} from './product-primitives';
import {
  type CatalogGenderFilter,
  extractFirstName,
  formatFragrancePrice,
  type FragranceCatalogItem,
  OLFACTORY_FAMILY_META,
  OLFACTORY_FAMILY_ORDER,
} from './product-view-types';

export type ClientDashboardViewProps = {
  userName: string;
  featuredProducts: readonly FragranceCatalogItem[];
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  onOpenProfile: () => void;
  onExploreCatalog: (preset?: {
    gender?: CatalogGenderFilter;
    family?: OlfactoryFamilyKey;
  }) => void;
  onSelectProduct: (product: FragranceCatalogItem) => void;
  onOpenConversations: () => void;
};

export function ClientDashboardView({
  userName,
  featuredProducts,
  loading = false,
  error = null,
  onRetry,
  onOpenProfile,
  onExploreCatalog,
  onSelectProduct,
  onOpenConversations,
}: ClientDashboardViewProps) {
  const { width } = useWindowDimensions();
  const tabBarInset = usePillBarInset();
  const reduceMotion = useReducedMotion();

  const horizontalPadding = width >= 640 ? spacing.xl : 18;
  const maxContainerWidth = 720;
  const greetingName = extractFirstName(userName);
  const heroImageKey = featuredProducts[0]?.imageKey ?? 'libre-intense';
  const [spotlightProduct, ...secondaryFeatured] = featuredProducts;
  const secondaryPair = secondaryFeatured.slice(0, 2);

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: horizontalPadding,
          paddingTop: spacing.xs + 2,
          paddingBottom: tabBarInset,
        }}>
        <View style={{ width: '100%', maxWidth: maxContainerWidth, alignSelf: 'center', gap: 20 }}>
          {/* Block 1: Personalized Greeting & Aura Profile Bar */}
          <Animated.View entering={reduceMotion ? undefined : FadeIn.duration(340)}>
            <RoleDashboardHeader
              eyebrow="Atelier personal"
              greetingName={greetingName}
              onOpenProfile={onOpenProfile}
            />
          </Animated.View>

          {/* Block 2: Editorial Wine Hero Banner with Fragrance Photography & Functional CTA */}
          <Animated.View entering={reduceMotion ? undefined : FadeInDown.duration(380).delay(50)}>
            <TactileCard
              scaleTo={0.985}
              accessibilityRole="button"
              accessibilityLabel="Explorar el catálogo completo de fragancias"
              onPress={() => onExploreCatalog()}
              style={[
                {
                  borderRadius: radii.xl,
                  borderCurve: 'continuous',
                  backgroundColor: colors.surfaceInverse,
                  padding: 18,
                  overflow: 'hidden',
                },
                shadows.soft,
              ]}>
              {/* Subtle warm ambient accent inside Wine card */}
              <View
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  right: -28,
                  top: -28,
                  width: 172,
                  height: 172,
                  borderRadius: radii.pill,
                  backgroundColor: colors.accent,
                  opacity: 0.28,
                }}
              />

              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
                <View style={{ flex: 1, gap: 10 }}>
                  <AuraText
                    variant="overline"
                    style={{ color: colors.highlightSoft, fontSize: 10.5, letterSpacing: 2.1 }}>
                    Selección editorial
                  </AuraText>

                  <AuraText
                    style={{
                      fontFamily: fontFamily.serifSemiBold,
                      fontSize: 28,
                      lineHeight: 31,
                      letterSpacing: -0.5,
                      color: colors.textOnInverse,
                    }}>
                    Elige una fragancia que{' '}
                    <AuraText
                      style={{
                        fontFamily: fontFamily.serifItalic,
                        fontSize: 28,
                        lineHeight: 31,
                        color: colors.highlightSoft,
                      }}>
                      hable por ti.
                    </AuraText>
                  </AuraText>

                  <AuraText
                    variant="caption"
                    style={{
                      color: colors.textOnInverse,
                      opacity: 0.84,
                      lineHeight: 18,
                    }}>
                    Recorre casas icónicas y conversa con un asesor sobre tus notas favoritas.
                  </AuraText>

                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      alignSelf: 'flex-start',
                      gap: 8,
                      marginTop: 2,
                      backgroundColor: colors.highlightSoft,
                      borderRadius: radii.pill,
                      paddingLeft: 14,
                      paddingRight: 8,
                      paddingVertical: 6,
                    }}>
                    <AuraText
                      variant="label"
                      style={{ fontSize: 13.5, color: colors.textOnAccent }}>
                      Explorar fragancias
                    </AuraText>
                    <View
                      style={{
                        width: 26,
                        height: 26,
                        borderRadius: radii.pill,
                        backgroundColor: colors.primary,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}>
                      <ArrowRight size={14} color={colors.textOnInverse} strokeWidth={2.2} />
                    </View>
                  </View>
                </View>

                <PerfumeStudioFrame
                  imageKey={heroImageKey}
                  width={108}
                  height={150}
                  padding={10}
                  radius={radii.lg}
                  accessibilityLabel="Fotografía editorial de fragancia"
                />
              </View>
            </TactileCard>
          </Animated.View>

          {/* Block 3: Differentiated Asymmetric Bento Pair — "Para ella" & "Para él" */}
          <Animated.View entering={reduceMotion ? undefined : FadeInDown.duration(380).delay(100)}>
            <View style={{ flexDirection: 'row', gap: 12 }}>
              {/* Card A: "Para ella" — Floral Muse tonal identity */}
              <TactileCard
                accessibilityRole="button"
                accessibilityLabel="Explorar fragancias para ella"
                onPress={() => onExploreCatalog({ gender: 'female' })}
                style={{
                  flex: 1.06,
                  borderRadius: radii.xl,
                  borderCurve: 'continuous',
                  backgroundColor: familyAccents.floral.soft,
                  borderWidth: 1,
                  borderColor: colors.surfaceRaised,
                  padding: 14,
                  gap: 10,
                  justifyContent: 'space-between',
                }}>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'flex-start',
                    justifyContent: 'space-between',
                  }}>
                  <View style={{ flex: 1, gap: 2 }}>
                    <AuraText
                      variant="overline"
                      style={{ fontSize: 9.5, letterSpacing: 1.8, color: familyAccents.floral.strong }}>
                      Colección
                    </AuraText>
                    <AuraText
                      style={{
                        fontFamily: fontFamily.serifSemiBold,
                        fontSize: 25,
                        lineHeight: 28,
                        color: colors.textPrimary,
                      }}>
                      Para ella
                    </AuraText>
                  </View>
                  <View
                    style={{
                      width: 30,
                      height: 30,
                      borderRadius: radii.pill,
                      backgroundColor: colors.surfaceRaised,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}>
                    <ArrowUpRight size={15} color={familyAccents.floral.strong} strokeWidth={2.2} />
                  </View>
                </View>

                <PerfumeStudioFrame
                  imageKey="miss-dior"
                  height={118}
                  padding={10}
                  radius={radii.md}
                  family="floral"
                  accessibilityLabel="Fragancias femeninas"
                />

                <AuraText
                  variant="caption"
                  style={{ color: familyAccents.floral.strong, fontFamily: fontFamily.sansMedium }}>
                  Estelas florales, luminosas y envolventes
                </AuraText>
              </TactileCard>

              {/* Card B: "Para él" — Architectural Sand & Wine contrast */}
              <TactileCard
                accessibilityRole="button"
                accessibilityLabel="Explorar fragancias para él"
                onPress={() => onExploreCatalog({ gender: 'male' })}
                style={{
                  flex: 0.96,
                  borderRadius: radii.xl,
                  borderCurve: 'continuous',
                  backgroundColor: colors.surface,
                  borderWidth: 1,
                  borderColor: colors.borderStrong,
                  padding: 14,
                  gap: 10,
                  justifyContent: 'space-between',
                }}>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'flex-start',
                    justifyContent: 'space-between',
                  }}>
                  <View style={{ flex: 1, gap: 2 }}>
                    <AuraText
                      variant="overline"
                      tone="brand"
                      style={{ fontSize: 9.5, letterSpacing: 1.8 }}>
                      Colección
                    </AuraText>
                    <AuraText
                      style={{
                        fontFamily: fontFamily.serifSemiBold,
                        fontSize: 25,
                        lineHeight: 28,
                        color: colors.textPrimary,
                      }}>
                      Para él
                    </AuraText>
                  </View>
                  <View
                    style={{
                      width: 30,
                      height: 30,
                      borderRadius: radii.pill,
                      backgroundColor: colors.primary,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}>
                    <ArrowUpRight size={15} color={colors.textOnInverse} strokeWidth={2.2} />
                  </View>
                </View>

                <PerfumeStudioFrame
                  imageKey="bleu-de-chanel"
                  height={118}
                  padding={10}
                  radius={radii.md}
                  accessibilityLabel="Fragancias masculinas"
                />

                <AuraText
                  variant="caption"
                  tone="secondary"
                  style={{ fontFamily: fontFamily.sansMedium }}>
                  Maderas nobles, cítricos y carácter
                </AuraText>
              </TactileCard>
            </View>
          </Animated.View>

          {/* Block 4: Quick Access by Olfactory Family (2x2 Bento Matrix) */}
          <Animated.View entering={reduceMotion ? undefined : FadeInDown.duration(380).delay(150)}>
            <View style={{ gap: 12 }}>
              <SectionHeading
                eyebrow="Mapa aromático"
                title="Familias olfativas"
                actionLabel="Ver catálogo"
                onAction={() => onExploreCatalog()}
              />

              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                {OLFACTORY_FAMILY_ORDER.map((family) => {
                  const accent = familyAccents[family];
                  const meta = OLFACTORY_FAMILY_META[family];
                  const Icon = meta.icon;

                  return (
                    <TactileCard
                      key={family}
                      accessibilityRole="button"
                      accessibilityLabel={`Explorar familia ${accent.label}`}
                      onPress={() => onExploreCatalog({ family })}
                      style={{
                        width: '48%',
                        flexGrow: 1,
                        borderRadius: radii.lg,
                        borderCurve: 'continuous',
                        backgroundColor: accent.soft,
                        padding: 14,
                        gap: 8,
                      }}>
                      <View
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                        }}>
                        <View
                          style={{
                            width: 34,
                            height: 34,
                            borderRadius: radii.pill,
                            backgroundColor: colors.surfaceRaised,
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}>
                          <Icon size={17} color={accent.strong} strokeWidth={2} />
                        </View>
                        <ArrowUpRight size={15} color={accent.strong} />
                      </View>

                      <View style={{ gap: 2 }}>
                        <AuraText
                          style={{
                            fontFamily: fontFamily.serifSemiBold,
                            fontSize: 21,
                            lineHeight: 24,
                            color: colors.textPrimary,
                          }}>
                          {accent.label}
                        </AuraText>
                        <AuraText
                          variant="caption"
                          numberOfLines={2}
                          style={{ color: accent.strong, fontSize: 12, lineHeight: 16 }}>
                          {meta.shortMood}
                        </AuraText>
                      </View>
                    </TactileCard>
                  );
                })}
              </View>
            </View>
          </Animated.View>

          {/* Block 5: Featured Fragrances Bento Showcase */}
          <Animated.View entering={reduceMotion ? undefined : FadeInDown.duration(400).delay(200)}>
            <View style={{ gap: 12 }}>
              <SectionHeading
                eyebrow="Curaduría"
                title="Fragancias destacadas"
                actionLabel="Explorar todo"
                onAction={() => onExploreCatalog()}
              />

              {loading ? (
                <View style={{ gap: 12 }}>
                  <ShimmerBlock height={138} radius={radii.xl} />
                  <View style={{ flexDirection: 'row', gap: 12 }}>
                    <ShimmerBlock height={190} radius={radii.lg} style={{ flex: 1 }} />
                    <ShimmerBlock height={190} radius={radii.lg} style={{ flex: 1 }} />
                  </View>
                </View>
              ) : error ? (
                <View
                  style={{
                    borderRadius: radii.xl,
                    backgroundColor: colors.surface,
                    borderWidth: 1,
                    borderColor: colors.borderStrong,
                    padding: 18,
                    gap: 10,
                  }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <AlertCircle size={18} color={colors.danger} />
                    <AuraText variant="bodyStrong">No pudimos cargar las destacadas</AuraText>
                  </View>
                  <AuraText variant="caption" tone="secondary">
                    {error}
                  </AuraText>
                  {onRetry ? (
                    <Button label="Reintentar" variant="outline" icon={RefreshCw} onPress={onRetry} />
                  ) : null}
                </View>
              ) : spotlightProduct ? (
                <View style={{ gap: 12 }}>
                  {/* Wide Bento Spotlight Card */}
                  <TactileCard
                    accessibilityRole="button"
                    accessibilityLabel={`Ver detalle de ${spotlightProduct.name} de ${spotlightProduct.brand}`}
                    onPress={() => onSelectProduct(spotlightProduct)}
                    style={[
                      {
                        borderRadius: radii.xl,
                        borderCurve: 'continuous',
                        backgroundColor: colors.surfaceRaised,
                        borderWidth: 1,
                        borderColor: colors.border,
                        padding: 14,
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 14,
                      },
                      shadows.soft,
                    ]}>
                    <PerfumeStudioFrame
                      imageKey={spotlightProduct.imageKey}
                      width={106}
                      height={128}
                      radius={radii.lg}
                      family={spotlightProduct.family}
                      accessibilityLabel={`Frasco de ${spotlightProduct.name}`}
                    />
                    <View style={{ flex: 1, gap: 6 }}>
                      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                        <FamilyBadge family={spotlightProduct.family} compact />
                        <GenderTag gender={spotlightProduct.gender} />
                      </View>
                      <AuraText variant="overline" tone="muted" style={{ fontSize: 10 }}>
                        {spotlightProduct.brand}
                      </AuraText>
                      <AuraText
                        numberOfLines={2}
                        style={{
                          fontFamily: fontFamily.serifSemiBold,
                          fontSize: 24,
                          lineHeight: 27,
                          color: colors.textPrimary,
                        }}>
                        {spotlightProduct.name}
                      </AuraText>
                      <AuraText
                        style={{
                          fontFamily: fontFamily.sansBold,
                          fontSize: 16,
                          color: colors.primary,
                        }}>
                        {formatFragrancePrice(spotlightProduct.price, spotlightProduct.currency)}
                      </AuraText>
                    </View>
                  </TactileCard>

                  {/* Secondary Featured Pair */}
                  {secondaryPair.length > 0 ? (
                    <View style={{ flexDirection: 'row', gap: 12 }}>
                      {secondaryPair.map((item) => (
                        <TactileCard
                          key={item.id}
                          accessibilityRole="button"
                          accessibilityLabel={`Ver detalle de ${item.name} de ${item.brand}`}
                          onPress={() => onSelectProduct(item)}
                          style={[
                            {
                              flex: 1,
                              borderRadius: radii.lg,
                              borderCurve: 'continuous',
                              backgroundColor: colors.surfaceRaised,
                              borderWidth: 1,
                              borderColor: colors.border,
                              padding: 11,
                              gap: 8,
                            },
                            shadows.soft,
                          ]}>
                          <PerfumeStudioFrame
                            imageKey={item.imageKey}
                            height={126}
                            radius={radii.md}
                            family={item.family}
                          />
                          <AuraText variant="overline" tone="muted" numberOfLines={1} style={{ fontSize: 9.5 }}>
                            {item.brand}
                          </AuraText>
                          <AuraText
                            numberOfLines={1}
                            style={{
                              fontFamily: fontFamily.serifSemiBold,
                              fontSize: 19,
                              lineHeight: 22,
                              color: colors.textPrimary,
                            }}>
                            {item.name}
                          </AuraText>
                          <AuraText
                            style={{
                              fontFamily: fontFamily.sansBold,
                              fontSize: 15,
                              color: colors.primary,
                            }}>
                            {formatFragrancePrice(item.price, item.currency)}
                          </AuraText>
                        </TactileCard>
                      ))}
                    </View>
                  ) : null}
                </View>
              ) : (
                <View
                  style={{
                    borderRadius: radii.xl,
                    borderCurve: 'continuous',
                    backgroundColor: colors.surfaceRaised,
                    borderWidth: 1,
                    borderColor: colors.border,
                    padding: 18,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 14,
                  }}>
                  <View
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: radii.pill,
                      backgroundColor: colors.surface,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}>
                    <Sparkles size={20} color={colors.accent} />
                  </View>
                  <View style={{ flex: 1, gap: 4 }}>
                    <AuraText variant="bodyStrong">Sin fragancias destacadas por ahora</AuraText>
                    <AuraText variant="caption" tone="secondary">
                      Aún no hay fragancias activas marcadas como destacadas.
                    </AuraText>
                    {onRetry ? (
                      <Button
                        label="Actualizar destacadas"
                        variant="outline"
                        icon={RefreshCw}
                        onPress={onRetry}
                      />
                    ) : null}
                  </View>
                </View>
              )}
            </View>
          </Animated.View>

          {/* Block 6: Personal Advisory & Conversations Bento Block */}
          <Animated.View entering={reduceMotion ? undefined : FadeInDown.duration(400).delay(240)}>
            <View
              style={{
                borderRadius: radii.xl,
                borderCurve: 'continuous',
                backgroundColor: colors.surface,
                borderWidth: 1,
                borderColor: colors.borderStrong,
                padding: 18,
                gap: 14,
                overflow: 'hidden',
              }}>
              <View
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  top: 0,
                  right: 0,
                  bottom: 0,
                  left: 0,
                  backgroundColor: colors.highlightSoft,
                  opacity: 0.42,
                }}
              />

              <View style={{ gap: 4 }}>
                <AuraText variant="overline" tone="brand" style={{ fontSize: 10.5 }}>
                  Asesoría personalizada
                </AuraText>
                <AuraText
                  style={{
                    fontFamily: fontFamily.serifSemiBold,
                    fontSize: 25,
                    lineHeight: 28,
                    color: colors.textPrimary,
                  }}>
                  Conversa antes de elegir
                </AuraText>
                <AuraText variant="caption" tone="primary" style={{ fontSize: 13.5, lineHeight: 19 }}>
                  Selecciona cualquier fragancia del catálogo para consultar sus notas con un asesor
                  o revisa tus conversaciones abiertas.
                </AuraText>
              </View>

              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                <TactileCard
                  accessibilityRole="button"
                  accessibilityLabel="Elegir una fragancia para recibir asesoría"
                  onPress={() => onExploreCatalog()}
                  style={{
                    flexGrow: 1,
                    minHeight: 46,
                    borderRadius: radii.pill,
                    backgroundColor: colors.primary,
                    paddingHorizontal: 16,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                  }}>
                  <Compass size={16} color={colors.highlightSoft} />
                  <AuraText variant="label" style={{ color: colors.textOnInverse }}>
                    Elegir fragancia
                  </AuraText>
                </TactileCard>

                <TactileCard
                  accessibilityRole="button"
                  accessibilityLabel="Ir a mis conversaciones"
                  onPress={onOpenConversations}
                  style={{
                    flexGrow: 1,
                    minHeight: 46,
                    borderRadius: radii.pill,
                    backgroundColor: colors.surfaceRaised,
                    borderWidth: 1,
                    borderColor: colors.borderStrong,
                    paddingHorizontal: 16,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                  }}>
                  <MessageCircle size={16} color={colors.primary} />
                  <AuraText variant="label" tone="brand">
                    Mis conversaciones
                  </AuraText>
                </TactileCard>
              </View>
            </View>
          </Animated.View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function SectionHeading({
  eyebrow,
  title,
  actionLabel,
  onAction,
}: {
  eyebrow: string;
  title: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'flex-end',
        justifyContent: 'space-between',
        gap: spacing.md,
      }}>
      <View style={{ flex: 1 }}>
        <AuraText variant="overline" tone="accent" style={{ fontSize: 10 }}>
          {eyebrow}
        </AuraText>
        <AuraText variant="title" style={{ marginTop: 2 }}>
          {title}
        </AuraText>
      </View>

      {actionLabel && onAction ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          hitSlop={states.hitSlop}
          onPress={onAction}
          style={({ pressed }) => ({
            paddingVertical: 4,
            opacity: pressed ? states.pressedOpacity : 1,
          })}>
          <AuraText variant="label" tone="accent" style={{ fontSize: 13.5 }}>
            {actionLabel}
          </AuraText>
        </Pressable>
      ) : null}
    </View>
  );
}
