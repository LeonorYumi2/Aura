import { AlertCircle, ArrowUpRight, Check, RefreshCw, Search, Sparkles, X } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, TextInput, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, useReducedMotion } from 'react-native-reanimated';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  colors,
  familyAccents,
  fontFamily,
  type OlfactoryFamilyKey,
  radii,
  shadows,
  spacing,
  states,
  typography,
} from '@/shared/theme';
import { AuraText, Button, usePillBarInset } from '@/shared/ui';

import {
  FamilyBadge,
  GenderTag,
  PerfumeStudioFrame,
  ShimmerBlock,
  TactileCard,
} from './product-primitives';
import {
  type CatalogGenderFilter,
  formatFragrancePrice,
  type FragranceCatalogItem,
  matchesGenderFilter,
  normalizeSearchText,
  OLFACTORY_FAMILY_META,
  OLFACTORY_FAMILY_ORDER,
} from './product-view-types';

export type CatalogViewProps = {
  products: readonly FragranceCatalogItem[];
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  onSelectProduct: (product: FragranceCatalogItem) => void;
  initialGender?: CatalogGenderFilter;
  initialFamily?: OlfactoryFamilyKey | null;
  initialQuery?: string;
  query?: string;
  onQueryChange?: (value: string) => void;
  eyebrow?: string;
  title?: string;
  subtitle?: string;
  emptyCatalogMessage?: string;
  showGenderFilter?: boolean;
  withTabBar?: boolean;
};

const GENDER_OPTIONS: readonly { key: CatalogGenderFilter; label: string }[] = [
  { key: 'all', label: 'Todas' },
  { key: 'female', label: 'Mujer' },
  { key: 'male', label: 'Hombre' },
];

export function CatalogView({
  products,
  loading = false,
  error = null,
  onRetry,
  onSelectProduct,
  initialGender = 'all',
  initialFamily = null,
  initialQuery = '',
  query: controlledQuery,
  onQueryChange,
  eyebrow = 'Catálogo Aura',
  title = 'Explorar esencias',
  subtitle = 'Filtra por género, familia olfativa o casa perfumista.',
  emptyCatalogMessage = 'Las fragancias del catálogo aparecerán aquí en cuanto estén sincronizadas.',
  showGenderFilter = true,
  withTabBar = true,
}: CatalogViewProps) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const tabBarInset = usePillBarInset();
  const reduceMotion = useReducedMotion();

  const [internalQuery, setInternalQuery] = useState(initialQuery);
  const [searchFocused, setSearchFocused] = useState(false);
  const [genderFilter, setGenderFilter] = useState<CatalogGenderFilter>(initialGender);
  const [selectedFamilies, setSelectedFamilies] = useState<readonly OlfactoryFamilyKey[]>(
    initialFamily ? [initialFamily] : [],
  );

  const activeQuery = controlledQuery ?? internalQuery;
  const setQuery = (next: string) => {
    if (controlledQuery === undefined) setInternalQuery(next);
    onQueryChange?.(next);
  };

  const toggleFamily = (family: OlfactoryFamilyKey) => {
    setSelectedFamilies((current) =>
      current.includes(family)
        ? current.filter((item) => item !== family)
        : [...current, family],
    );
  };

  const hasActiveFilters =
    activeQuery.trim().length > 0 ||
    (showGenderFilter && genderFilter !== 'all') ||
    selectedFamilies.length > 0;

  const clearFilters = () => {
    setQuery('');
    setGenderFilter('all');
    setSelectedFamilies([]);
  };

  const filteredProducts = useMemo(() => {
    const normalizedQuery = normalizeSearchText(activeQuery);
    return products.filter((item) => {
      if (showGenderFilter && !matchesGenderFilter(item.gender, genderFilter)) {
        return false;
      }
      if (selectedFamilies.length > 0 && !selectedFamilies.includes(item.family)) {
        return false;
      }
      if (normalizedQuery.length > 0) {
        const haystack = `${normalizeSearchText(item.name)} ${normalizeSearchText(item.brand)}`;
        if (!haystack.includes(normalizedQuery)) return false;
      }
      return true;
    });
  }, [products, showGenderFilter, genderFilter, selectedFamilies, activeQuery]);

  const horizontalPadding = width >= 640 ? spacing.xl : 18;
  const maxContainerWidth = 920;
  const containerWidth = Math.min(width - insets.left - insets.right, maxContainerWidth);
  const usableWidth = containerWidth - horizontalPadding * 2;
  const cardGap = 12;
  const columns = usableWidth >= 700 ? 3 : usableWidth >= 332 ? 2 : 1;
  const cardWidth = Math.floor((usableWidth - cardGap * (columns - 1)) / columns);

  return (
    <SafeAreaView
      edges={withTabBar ? ['top', 'left', 'right'] : ['top', 'left', 'right', 'bottom']}
      style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          flexGrow: 1,
          paddingHorizontal: horizontalPadding,
          paddingTop: spacing.sm + 2,
          paddingBottom: withTabBar ? tabBarInset : spacing.xxl,
        }}>
        <View style={{ width: '100%', maxWidth: maxContainerWidth, alignSelf: 'center', gap: 16 }}>
          {/* Editorial Header */}
          <Animated.View entering={reduceMotion ? undefined : FadeIn.duration(340)}>
            <View style={{ gap: spacing.xs }}>
              <AuraText variant="overline" tone="accent">
                {eyebrow}
              </AuraText>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'flex-end',
                  justifyContent: 'space-between',
                  gap: spacing.md,
                }}>
                <AuraText variant="headline" accessibilityRole="header" style={{ flex: 1 }}>
                  {title}
                </AuraText>
                {!loading && products.length > 0 ? (
                  <View
                    style={{
                      borderRadius: radii.pill,
                      backgroundColor: colors.surface,
                      borderWidth: 1,
                      borderColor: colors.border,
                      paddingHorizontal: spacing.md,
                      paddingVertical: 5,
                      marginBottom: 3,
                    }}>
                    <AuraText
                      variant="caption"
                      tone="brand"
                      style={{ fontFamily: fontFamily.sansSemiBold }}>
                      {filteredProducts.length}{' '}
                      {filteredProducts.length === 1 ? 'fragancia' : 'fragancias'}
                    </AuraText>
                  </View>
                ) : null}
              </View>
              <AuraText variant="caption" tone="secondary" style={{ fontSize: 14, lineHeight: 20 }}>
                {subtitle}
              </AuraText>
            </View>
          </Animated.View>

          {/* Search Input by Name & Brand */}
          <Animated.View entering={reduceMotion ? undefined : FadeInDown.duration(360).delay(50)}>
            <View
              style={[
                {
                  flexDirection: 'row',
                  alignItems: 'center',
                  minHeight: states.minTouchTarget + 4,
                  borderRadius: radii.pill,
                  borderWidth: searchFocused ? 1.5 : 1,
                  borderColor: searchFocused ? colors.focus : colors.borderStrong,
                  backgroundColor: colors.surfaceRaised,
                  paddingHorizontal: spacing.lg,
                  gap: spacing.sm + 2,
                },
                shadows.soft,
              ]}>
              <Search size={18} color={searchFocused ? colors.accent : colors.textMuted} />
              <TextInput
                value={activeQuery}
                onChangeText={setQuery}
                placeholder="Buscar por fragancia o marca..."
                placeholderTextColor={colors.textMuted}
                accessibilityLabel="Buscar por nombre de fragancia o marca"
                autoCapitalize="none"
                autoCorrect={false}
                returnKeyType="search"
                selectionColor={colors.accent}
                cursorColor={colors.accent}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setSearchFocused(false)}
                style={[
                  typography.body,
                  { flex: 1, color: colors.textPrimary, paddingVertical: spacing.sm + 2 },
                ]}
              />
              {activeQuery.length > 0 ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Limpiar búsqueda"
                  hitSlop={states.hitSlop}
                  onPress={() => setQuery('')}
                  style={({ pressed }) => ({
                    width: 30,
                    height: 30,
                    borderRadius: radii.pill,
                    backgroundColor: colors.surface,
                    alignItems: 'center',
                    justifyContent: 'center',
                    opacity: pressed ? states.pressedOpacity : 1,
                  })}>
                  <X size={15} color={colors.primary} />
                </Pressable>
              ) : null}
            </View>
          </Animated.View>

          {/* Combinable Filters: Gender Segmented Track + Olfactory Family Chips */}
          <Animated.View entering={reduceMotion ? undefined : FadeInDown.duration(380).delay(90)}>
            <View style={{ gap: 12 }}>
              {showGenderFilter ? (
                <View
                  accessibilityRole="tablist"
                  style={{
                    flexDirection: 'row',
                    backgroundColor: colors.surface,
                    borderRadius: radii.pill,
                    padding: 4,
                    borderWidth: 1,
                    borderColor: colors.border,
                    gap: 4,
                  }}>
                  {GENDER_OPTIONS.map((option) => {
                    const selected = genderFilter === option.key;
                    return (
                      <TactileCard
                        key={option.key}
                        scaleTo={0.98}
                        accessibilityRole="tab"
                        accessibilityLabel={`Filtrar por ${option.label}`}
                        accessibilityState={{ selected }}
                        onPress={() => setGenderFilter(option.key)}
                        style={{
                          flex: 1,
                          minHeight: 40,
                          borderRadius: radii.pill,
                          backgroundColor: selected ? colors.primary : 'transparent',
                          alignItems: 'center',
                          justifyContent: 'center',
                          paddingHorizontal: spacing.md,
                        }}>
                        <AuraText
                          variant="label"
                          style={{
                            fontSize: 13.5,
                            color: selected ? colors.textOnInverse : colors.textSecondary,
                          }}>
                          {option.label}
                        </AuraText>
                      </TactileCard>
                    );
                  })}
                </View>
              ) : null}

              <View
                style={{
                  flexDirection: 'row',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  gap: spacing.sm,
                }}>
                {OLFACTORY_FAMILY_ORDER.map((family) => {
                  const accent = familyAccents[family];
                  const Icon = OLFACTORY_FAMILY_META[family].icon;
                  const active = selectedFamilies.includes(family);

                  return (
                    <TactileCard
                      key={family}
                      scaleTo={0.96}
                      accessibilityRole="checkbox"
                      accessibilityLabel={`Familia ${accent.label}`}
                      accessibilityState={{ checked: active }}
                      onPress={() => toggleFamily(family)}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 6,
                        minHeight: 38,
                        borderRadius: radii.pill,
                        paddingHorizontal: spacing.md,
                        paddingVertical: 7,
                        backgroundColor: active ? accent.strong : accent.soft,
                        borderWidth: 1,
                        borderColor: active ? accent.strong : colors.surfaceRaised,
                      }}>
                      {active ? (
                        <Check size={13} color={colors.textOnInverse} strokeWidth={2.5} />
                      ) : (
                        <Icon size={13} color={accent.strong} strokeWidth={2} />
                      )}
                      <AuraText
                        variant="caption"
                        style={{
                          fontFamily: fontFamily.sansSemiBold,
                          fontSize: 12.5,
                          color: active ? colors.textOnInverse : accent.strong,
                        }}>
                        {accent.label}
                      </AuraText>
                    </TactileCard>
                  );
                })}

                {hasActiveFilters ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Restablecer todos los filtros"
                    hitSlop={states.hitSlop}
                    onPress={clearFilters}
                    style={({ pressed }) => ({
                      minHeight: 38,
                      paddingHorizontal: spacing.md,
                      borderRadius: radii.pill,
                      borderWidth: 1,
                      borderColor: colors.borderStrong,
                      alignItems: 'center',
                      justifyContent: 'center',
                      opacity: pressed ? states.pressedOpacity : 1,
                    })}>
                    <AuraText variant="caption" tone="brand" style={{ fontFamily: fontFamily.sansSemiBold }}>
                      Limpiar
                    </AuraText>
                  </Pressable>
                ) : null}
              </View>
            </View>
          </Animated.View>

          {/* Content States: Skeleton, Error, Empty, or Responsive 2-Column Grid */}
          {loading ? (
            <View
              accessibilityLabel="Cargando catálogo de fragancias"
              style={{ flexDirection: 'row', flexWrap: 'wrap', gap: cardGap, marginTop: 4 }}>
              {Array.from({ length: 6 }).map((_, index) => (
                <View
                  key={index}
                  style={{
                    width: cardWidth,
                    borderRadius: radii.lg,
                    backgroundColor: colors.surfaceRaised,
                    borderWidth: 1,
                    borderColor: colors.border,
                    padding: 12,
                    gap: 10,
                  }}>
                  <ShimmerBlock height={columns === 1 ? 176 : 148} radius={radii.md} />
                  <ShimmerBlock height={14} width="48%" radius={radii.pill} />
                  <ShimmerBlock height={20} width="84%" radius={radii.sm} />
                  <ShimmerBlock height={18} width="40%" radius={radii.sm} />
                </View>
              ))}
            </View>
          ) : error ? (
            <View
              style={{
                borderRadius: radii.xl,
                backgroundColor: colors.surface,
                borderWidth: 1,
                borderColor: colors.borderStrong,
                padding: spacing.xl,
                gap: spacing.md,
                marginTop: spacing.xs,
              }}>
              <View
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: radii.pill,
                  backgroundColor: colors.surfaceRaised,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                <AlertCircle size={22} color={colors.danger} />
              </View>
              <AuraText variant="title">No pudimos cargar las fragancias</AuraText>
              <AuraText tone="secondary">{error}</AuraText>
              {onRetry ? (
                <Button label="Reintentar" variant="primary" icon={RefreshCw} onPress={onRetry} />
              ) : null}
            </View>
          ) : products.length === 0 ? (
            <View
              style={{
                borderRadius: radii.xl,
                backgroundColor: colors.surface,
                borderWidth: 1,
                borderColor: colors.border,
                padding: spacing.xl,
                gap: spacing.md,
                marginTop: spacing.xs,
              }}>
              <View
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: radii.pill,
                  backgroundColor: colors.highlightSoft,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                <Sparkles size={20} color={colors.primary} />
              </View>
              <AuraText variant="title">Catálogo en preparación</AuraText>
              <AuraText tone="secondary">{emptyCatalogMessage}</AuraText>
              {onRetry ? (
                <Button label="Actualizar catálogo" variant="outline" icon={RefreshCw} onPress={onRetry} />
              ) : null}
            </View>
          ) : filteredProducts.length === 0 ? (
            <View
              style={{
                borderRadius: radii.xl,
                backgroundColor: colors.surface,
                borderWidth: 1,
                borderColor: colors.border,
                padding: spacing.xl,
                gap: spacing.md,
                marginTop: spacing.xs,
              }}>
              <AuraText variant="title">Sin coincidencias para tu selección</AuraText>
              <AuraText tone="secondary">
                Prueba con otro término de búsqueda o combina otras familias olfativas.
              </AuraText>
              <Button label="Restablecer filtros" variant="accent" onPress={clearFilters} />
            </View>
          ) : (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: cardGap, marginTop: 2 }}>
              {filteredProducts.map((product, index) => (
                <Animated.View
                  key={product.id}
                  entering={
                    reduceMotion
                      ? undefined
                      : FadeInDown.duration(340).delay(Math.min(index * 45, 260))
                  }
                  style={{ width: cardWidth }}>
                  <CatalogProductCard
                    product={product}
                    imageHeight={columns === 1 ? 188 : 154}
                    onPress={() => onSelectProduct(product)}
                  />
                </Animated.View>
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function CatalogProductCard({
  product,
  imageHeight,
  onPress,
}: {
  product: FragranceCatalogItem;
  imageHeight: number;
  onPress: () => void;
}) {
  const accent = familyAccents[product.family];

  return (
    <TactileCard
      accessibilityRole="button"
      accessibilityLabel={`${product.name} de ${product.brand}, ${formatFragrancePrice(product.price, product.currency)}`}
      onPress={onPress}
      style={[
        {
          borderRadius: radii.lg,
          borderCurve: 'continuous',
          backgroundColor: colors.surfaceRaised,
          borderWidth: 1,
          borderColor: colors.border,
          padding: 11,
          gap: 10,
        },
        shadows.soft,
      ]}>
      <View>
        <PerfumeStudioFrame
          imageKey={product.imageKey}
          height={imageHeight}
          radius={radii.md}
          family={product.family}
          accessibilityLabel={`Frasco de ${product.name}`}
        />
        <View
          style={{
            position: 'absolute',
            top: 8,
            left: 8,
          }}>
          <FamilyBadge family={product.family} compact />
        </View>
      </View>

      <View style={{ gap: 4, paddingHorizontal: 2 }}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 6,
          }}>
          <AuraText
            variant="overline"
            tone="muted"
            numberOfLines={1}
            style={{ flex: 1, fontSize: 10, letterSpacing: 1.5 }}>
            {product.brand}
          </AuraText>
          <GenderTag gender={product.gender} />
        </View>

        <AuraText
          numberOfLines={2}
          style={{
            fontFamily: fontFamily.serifSemiBold,
            fontSize: 21,
            lineHeight: 24,
            letterSpacing: -0.3,
            color: colors.textPrimary,
            minHeight: 48,
          }}>
          {product.name}
        </AuraText>

        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginTop: 2,
            paddingTop: 8,
            borderTopWidth: 1,
            borderColor: colors.border,
          }}>
          <AuraText
            style={{
              fontFamily: fontFamily.sansBold,
              fontSize: 16,
              lineHeight: 20,
              color: colors.primary,
            }}>
            {formatFragrancePrice(product.price, product.currency)}
          </AuraText>

          <View
            style={{
              width: 30,
              height: 30,
              borderRadius: radii.pill,
              backgroundColor: accent.soft,
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <ArrowUpRight size={15} color={accent.strong} strokeWidth={2.2} />
          </View>
        </View>
      </View>
    </TactileCard>
  );
}
