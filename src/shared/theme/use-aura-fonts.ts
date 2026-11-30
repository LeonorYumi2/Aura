import { CormorantGaramond_500Medium } from '@expo-google-fonts/cormorant-garamond/500Medium';
import { CormorantGaramond_500Medium_Italic } from '@expo-google-fonts/cormorant-garamond/500Medium_Italic';
import { CormorantGaramond_600SemiBold } from '@expo-google-fonts/cormorant-garamond/600SemiBold';
import { PlusJakartaSans_400Regular } from '@expo-google-fonts/plus-jakarta-sans/400Regular';
import { PlusJakartaSans_500Medium } from '@expo-google-fonts/plus-jakarta-sans/500Medium';
import { PlusJakartaSans_600SemiBold } from '@expo-google-fonts/plus-jakarta-sans/600SemiBold';
import { PlusJakartaSans_700Bold } from '@expo-google-fonts/plus-jakarta-sans/700Bold';
import { useFonts } from 'expo-font';

import { fontFamily } from './tokens';

/** Loads only the weights declared in `fontFamily`. Returns [loaded, error]. */
export function useAuraFonts() {
  return useFonts({
    [fontFamily.sans]: PlusJakartaSans_400Regular,
    [fontFamily.sansMedium]: PlusJakartaSans_500Medium,
    [fontFamily.sansSemiBold]: PlusJakartaSans_600SemiBold,
    [fontFamily.sansBold]: PlusJakartaSans_700Bold,
    [fontFamily.serif]: CormorantGaramond_500Medium,
    [fontFamily.serifSemiBold]: CormorantGaramond_600SemiBold,
    [fontFamily.serifItalic]: CormorantGaramond_500Medium_Italic,
  });
}
