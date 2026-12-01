# Estado del Proyecto — Aura

Última actualización: **Fase 4 — Chat contextualizado integrado**.

- Los chats de ambos roles, la asesoría de catálogo y las consultas recientes del vendedor consumen datos de Supabase. El hilo valida la conversación con la bandeja autorizada y sincroniza el historial al reconectar.
- Pendiente de validación con dos cuentas reales y dispositivos: envío y recepción, aislamiento de conversaciones, reconexión, navegación y teclado.

## Fase 2

- Supabase Auth conectado con inicio de sesión, alta de clientes, restauración de sesión, perfil y cierre de sesión. La persistencia usa SQLite KV y la renovación nativa sigue el estado de la app.
- El rol se lee de `public.profiles`. El registro envía el nombre al trigger de Supabase y el enrutamiento protege las áreas de cliente y vendedor.
- Se añadieron formularios Amber Muse y un perfil común para ambos roles. La aplicación usa las variables públicas documentadas en `.env.example`.
- TypeScript, Expo lint, Expo Doctor (21/21) y exportación web completados. En alojamiento web propio, servir la app con COEP y COOP para habilitar SQLite.
- Cierre visual de Fase 2: icono Signature y splash nativo, cápsula del 82 %, encabezado de auth independiente, diálogo centrado y bienvenida de 1,5 s solo tras login explícito.
- Pendiente de prueba manual con cuentas reales: alta de cliente, entrada de vendedor, arranque en frío, enlaces del rol opuesto y cierre de sesión.

---

## 1. Avances completados en Fase 1

- **Stack base sobre Expo SDK 57 (`~57.0.34`) y React Native `0.86.3`** conservando la versión instalada y `strict: true` en TypeScript.
- **Integración de Uniwind + Tailwind CSS v4**: configuración de `metro.config.js` con `withUniwindConfig` y variables `@theme` en `src/global.css`.
- **Tipografía e iconografía instaladas**: `Plus Jakarta Sans`, `Cormorant Garamond`, `lucide-react-native`, `react-native-svg` y `lottie-react-native` resueltas con `npx expo install` (sin `--force` ni `--legacy-peer-deps`).
- **Sistema de diseño Amber Muse centralizado** en `src/shared/theme/` y componentes base reutilizables en `src/shared/ui/` (`AuraText`, `Button`, `TextField`, `Surface`, `Screen`, `ScentDiffusion`, `PendingScreen`).
- **Navegación `FloatingPillBar` implementada**:
  - Cápsula flotante `Wine` con pestaña activa `Nectar` (icono + etiqueta), transición Reanimated, accesibilidad (`tablist` / `tab`) e insets seguros para Android/iOS (`usePillBarInset`).
  - Configuración diferenciada por rol:
    - **Cliente** (`/client/*`): `Inicio`, `Explorar`, `Chats`, `Perfil`.
    - **Vendedor** (`/seller/*`): `Panel`, `Productos`, `Consultas`, `Perfil`.
  - Ocultación estructural en `(auth)/*` y en `chat/[conversationId]`.
- **Primera pantalla visual (`WelcomeScreen`)**: composición editorial asimétrica con paleta Amber Muse, chips de las cuatro familias olfativas, difusión orgánica animada (`ScentDiffusion`), wordmark tipográfico temporal y CTA conectado a `/login` sin sesión simulada.
- **Arquitectura Clean preparada** (`features/auth`, `features/products`, `features/chat`, `shared`, `infrastructure`, `di`) con contratos puros de dominio y limpieza del contenido de demostración inicial de Expo.

---

## 2. Compatibilidad de backends

- **Supabase (`@supabase/supabase-js`) en SDK 57**:
  - Requiere `react-native-url-polyfill/auto` para conexiones WebSocket (`wss://`) de Supabase Realtime.
  - Requiere adaptador de almacenamiento explícito (`expo-sqlite` KV-store o `expo-secure-store`) y `detectSessionInUrl: false` porque `localStorage` no existe en el runtime nativo.
- **Appwrite en SDK 57**:
  - `react-native-appwrite` presenta historial de fricción con `expo-file-system` (migración de APIs clásicas a `expo-file-system/legacy` desde SDK 54+) y advertencias de dependencias duplicadas en `expo-doctor`.
  - Mitigación prevista para la fase de migración: dado que Aura no sube archivos multimedia desde el cliente, evaluar el SDK `appwrite` universal sobre `fetch`/WebSocket nativo o validar `react-native-appwrite` contra `npx expo-doctor` manteniendo toda referencia encapsulada dentro de `features/*/data` e `infrastructure/`.

---

## 3. Verificaciones ejecutadas

> Nota de transparencia: solo se registran verificaciones efectivamente corridas por CLI en este entorno; **no** se ejecutó prueba manual interactiva en dispositivo físico ni emulador Android/iOS durante esta sesión automatizada.

- `npx tsc --noEmit`: ejecutado — **0 errores**.
- `npx expo lint`: ejecutado — **0 errores y 0 advertencias** (`eslint.config.js` con `eslint-config-expo/flat`).
- `npx expo-doctor`: ejecutado — **21/21 comprobaciones superadas** sin incidencias detectadas.
- `npx expo start`: ejecutado — servidor Metro activo (`packager-status:running`) y compilación completa del bundle inicial de Android (`HTTP 200`, ~14.0 MB) incluyendo Expo Router, fuentes y Uniwind (`uniwind-types.d.ts` generado).

---

## 4. Pendientes reales para siguientes fases

1. **Identidad Signature**: verificar el icono adaptativo y el splash en una compilación nativa.
2. **Fase 3 — Catálogo y dashboards**: carga de las 8 fragancias en las 4 familias olfativas, pantallas de exploración, detalle de fragancia y vistas diferenciadas de cliente y vendedor.
3. **Migración posterior**: implementar el adaptador Appwrite conservando los contratos del chat.
4. **Validación manual en dispositivo Android / iOS**: comprobar visualmente márgenes de navegación por gestos/3 botones en Android y fluidez a 60fps de `FloatingPillBar` y `WelcomeScreen`.
