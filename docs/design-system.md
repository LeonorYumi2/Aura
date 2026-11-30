# Sistema de Diseño — Amber Muse

**Amber Muse** define el lenguaje visual de Aura: **Contemporary Luxury + Material Expressive**, combinando la claridad estructural y ergonomía móvil inspirada en la banca móvil de Banco Pichincha con una sensibilidad editorial propia de la perfumería contemporánea.

Los tokens están centralizados en [`src/shared/theme/tokens.ts`](../src/shared/theme/tokens.ts) (consumo en TypeScript, Reanimated e iconografía) y espejados como variables `@theme` en [`src/global.css`](../src/global.css) para clases utilitarias con **Uniwind + Tailwind CSS v4**.

---

## 1. Paleta principal

| Token | Hex | Uso principal |
| :--- | :--- | :--- |
| `wine` | `#502C42` | Acción primaria, superficie inversa editorial, cápsula de navegación (`FloatingPillBar`). |
| `muse` | `#A65D70` | Acento editorial, foco de campos de entrada, énfasis tipográfico. |
| `copper` | `#CC8064` | Destacado cálido, detalles de marca y partículas olfativas. |
| `nectar` | `#EBC1A9` | Acento suave de alto contraste sobre `wine` (pestaña activa y CTA sobre fondo inverso). |
| `canvas` | `#FAF4ED` | Lienzo base cálido de toda la aplicación (sustituye el blanco puro). |

### Roles semánticos (`colors`)

| Rol | Valor | Propósito |
| :--- | :--- | :--- |
| `background` | `#FAF4ED` (`canvas`) | Fondo base de pantallas. |
| `surface` | `#F4E8DE` | Tarjetas secundarias y contenedores agrupados. |
| `surfaceRaised` | `#FFFBF7` | Superficies elevadas y campos de entrada. |
| `surfaceInverse` | `#502C42` (`wine`) | Bloques de cierre editorial y navegación flotante. |
| `textPrimary` | `#2E1A27` | Títulos y lectura principal de alto contraste. |
| `textSecondary` | `#6E5262` | Subtítulos, descripciones y etiquetas secundarias. |
| `textMuted` | `#9A8290` | Placeholders y metadatos discretos. |
| `textOnInverse` | `#FAF4ED` | Texto claro sobre superficies `wine`. |
| `textOnAccent` | `#502C42` | Texto oscuro sobre cápsulas `nectar`. |
| `border` / `borderStrong` | `#E4D3C6` / `#C9AFA0` | Divisores sutiles y contornos de botones `outline`. |
| `danger` / `success` | `#A63D40` / `#586A43` | Estados de validación y confirmación. |

---

## 2. Acentos por familia olfativa (`familyAccents`)

Cada familia olfativa posee un par armónico **superficie suave / acento profundo** con contraste legible:

| Familia | Clave | Superficie (`soft`) | Acento / Texto (`strong`) |
| :--- | :--- | :--- | :--- |
| **Floral** | `floral` | `#EDD2DB` | `#984C69` |
| **Cítrica** | `citrus` | `#F6DFC0` | `#A56C2D` |
| **Amaderada** | `woody` | `#DBE1CB` | `#586A43` |
| **Ambarada** | `amber` | `#EBC7AE` | `#A15C3D` |

---

## 3. Tipografía

- **Editorial (Display y titulares)**: `Cormorant Garamond` (`500Medium`, `500Medium_Italic`, `600SemiBold`). Aporta carácter de perfumería de autor sin caer en caligrafías ornamentales.
- **Interfaz y lectura**: `Plus Jakarta Sans` (`400Regular`, `500Medium`, `600SemiBold`, `700Bold`). Garantiza legibilidad móvil, numerales claros y jerarquía funcional en botones, inputs y pestañas.

### Escala tipográfica (`typography`)

| Variante | Fuente | Tamaño / Línea | Tracking | Uso |
| :--- | :--- | :--- | :--- | :--- |
| `display` | Cormorant Garamond Medium | `64 / 64` | `-1.5` | Portada de bienvenida y piezas héroe. |
| `headline` | Cormorant Garamond SemiBold | `34 / 38` | `-0.5` | Encabezados principales de pantalla. |
| `title` | Plus Jakarta Sans SemiBold | `20 / 26` | `-0.2` | Títulos de sección y tarjetas. |
| `body` / `bodyStrong` | Plus Jakarta Sans Regular / Medium | `16 / 24` | `0` | Párrafos, mensajes y contenido general. |
| `label` | Plus Jakarta Sans SemiBold | `14 / 18` | `0.1` | Botones, pestaña activa e inputs. |
| `caption` | Plus Jakarta Sans Regular | `13 / 18` | `0.1` | Notas auxiliares, chips y estados. |
| `overline` | Plus Jakarta Sans SemiBold | `11 / 14` | `2.2` | Antetítulos en mayúsculas. |

---

## 4. Espaciado, radios, elevación y movimiento

- **Espaciado (`spacing`, base 4pt)**: `xxs: 2`, `xs: 4`, `sm: 8`, `md: 12`, `lg: 16`, `xl: 24`, `xxl: 32`, `xxxl: 48`.
- **Radios (`radii`, `borderCurve: 'continuous'`)**: `sm: 10`, `md: 16`, `lg: 24`, `xl: 32`, `pill: 999`.
- **Sombras (`shadows`)**: teñidas con `wine` (`#502C42`) y nunca negro puro:
  - `soft`: opacidad `0.08`, radio `12`, elevación `2` para tarjetas destacadas.
  - `floating`: opacidad `0.22`, radio `18`, elevación `8` reservada a `FloatingPillBar`.
- **Estados interactivos (`states`)**: objetivo táctil mínimo de `48dp`, escala de presión `0.97` con muelle Reanimated (`damping: 18, stiffness: 220`), opacidad deshabilitada `0.45`.
- **Accesibilidad de movimiento**: las animaciones ambientales (`ScentDiffusion`) respetan `useReducedMotion()`.

---

## 5. Componentes base (`src/shared/ui/`)

- `AuraText`: primitiva tipográfica conectada a variantes y tonos semánticos.
- `Button`: botón en cápsula (`primary`, `accent`, `outline`) con microinteracción táctil en Reanimated e icono opcional encapsulado.
- `TextField`: campo de entrada accesible con etiqueta, icono Lucide, foco semántico (`muse`) y mensajes de ayuda/error con `accessibilityLiveRegion`.
- `Surface`: contenedor versátil con soporte para tonos de superficie y acentos por familia olfativa.
- `Screen`: contenedor raíz con `SafeAreaView` y cálculo automático de reserva inferior (`usePillBarInset`) para evitar solapamientos con la navegación flotante.
- `FloatingPillBar` + `RouterPillBar` + `RoleTabsLayout`: barra inferior flotante en cápsula `wine`, indicador activo en `nectar` con icono + etiqueta animada con Reanimated, iconos Lucide, roles `tablist`/`tab` de accesibilidad y respeto del área segura inferior en Android e iOS.
- `ScentDiffusion`: composición vectorial orgánica que evoca la difusión de una fragancia (con wordmark tipográfico temporal mientras se aprueba el isotipo definitivo).

---

## 6. Antipautas explícitas

- No usar fondos `#FFFFFF` dominantes ni monotonía grisácea.
- No usar emojis como iconografía ni ilustraciones genéricas externas.
- No usar sombras duras, gradientes decorativos sin función ni estética de invitación nupcial.
