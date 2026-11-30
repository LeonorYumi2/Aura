# Aura

Aplicación móvil de descubrimiento y asesoría personalizada de fragancias, construida con **Expo (SDK 57)**, **React Native 0.86**, **TypeScript estricto**, **Expo Router** y **Clean Architecture + SOLID**.

## Alcance funcional

Aura conecta dos roles alrededor de un catálogo curado de **ocho fragancias ficticias** agrupadas en **cuatro familias olfativas** (*Floral*, *Cítrica*, *Amaderada* y *Ambarada*):

- **Cliente**: explorar fragancias por familia, consultar fichas olfativas, iniciar conversaciones contextualizadas por producto, revisar historial y gestionar su perfil.
- **Vendedor**: gestionar la vista de sus productos asignados, recibir consultas vinculadas a cada fragancia, responder mensajes en tiempo real y consultar su panel.

**Fuera de alcance**: pagos, carrito de compras, gestión de pedidos, chatbots automatizados o catálogos masivos.

## Requerimientos y stack técnico

- **Node.js** LTS y `npm` (gestión de paquetes compatible con SDK mediante `npx expo install`).
- **Expo SDK 57** (`~57.0.34`) + **React Native 0.86.3** (New Architecture activa por defecto).
- **TypeScript** (`~6.0.3`, `strict: true`).
- **Expo Router** (`~57.0.32`) con rutas tipadas (`typedRoutes: true`) y React Compiler activo.
- **Estilos y UI**: **Uniwind** (`^1.14.0`) + **Tailwind CSS v4** (`^4.3.5`), tokens centralizados en `src/shared/theme/`.
- **Animación e iconografía**: `react-native-reanimated` (`4.5.1`), `lottie-react-native` (`~7.3.8`), `react-native-svg` (`15.15.4`), `lucide-react-native` (`^1.84.0`).
- **Tipografía**: `Plus Jakarta Sans` (interfaz) y `Cormorant Garamond` (editorial).
- **Backend previsto** (fases siguientes): mensajería y datos inicialmente sobre **Supabase Realtime** y migración posterior a **Appwrite**, desacoplados tras contratos de dominio.

## Comandos principales

```bash
npx expo start          # Iniciar servidor de desarrollo Metro
npx tsc --noEmit        # Verificación estricta de tipos
npx expo lint           # Linter del proyecto
npx expo-doctor         # Diagnóstico de salud y compatibilidad con el SDK
npx expo install <pkg>  # Instalar dependencias compatibles con Expo SDK 57
```

## Arquitectura

El código fuente se organiza en `src/` bajo **Clean Architecture por funcionalidades**:

```text
src/
├── app/                   # Rutas Expo Router (delegan presentación a features/)
│   ├── _layout.tsx        # Stack raíz, carga de fuentes y splash
│   ├── index.tsx          # Pantalla editorial de bienvenida
│   ├── (auth)/            # Flujo de autenticación (sin barra inferior)
│   ├── client/            # Pestañas del rol Cliente (Floating Pill Bar)
│   ├── seller/            # Pestañas del rol Vendedor (Floating Pill Bar)
│   └── chat/[conversationId].tsx # Conversación contextualizada (sin barra inferior)
├── features/
│   ├── auth/              # domain/, presentation/ (application/ y data/ en Fase 2)
│   ├── products/          # domain/ (modelos y contrato ProductRepository)
│   └── chat/              # domain/ (modelos y contrato ChatRepository con Realtime)
├── shared/
│   ├── theme/             # Tokens Amber Muse y carga tipográfica
│   ├── ui/                # Primitivas visuales y FloatingPillBar reutilizable
│   └── utils/             # Utilidades transversales puras
├── infrastructure/        # Clientes externos (Supabase / Appwrite en fases posteriores)
└── di/                    # Composición e inyección de dependencias
```

### Reglas de dependencia

1. `domain` es TypeScript puro: no importa React Native, Expo ni SDKs de terceros.
2. `application` orquesta casos de uso dependiendo únicamente de contratos de `domain`.
3. `data` implementa los repositorios del dominio y encapsula proveedores externos (`Supabase` hoy, `Appwrite` después) mediante adaptadores intercambiables.
4. `presentation` consume casos de uso inyectados desde `di/` y componentes de `shared/ui`.
5. `src/app/` define únicamente navegación y delega las vistas a `features/*/presentation`.

## Decisiones esenciales y compatibilidad anticipada (Supabase -> Appwrite)

Antes de implementar los backends en fases posteriores, se identificaron los puntos técnicos críticos con **Expo SDK 57 / React Native 0.86**:

1. **Aislamiento de transporte Realtime**: `ChatRepository.subscribe()` devuelve una función `Unsubscribe` agnóstica al proveedor, evitando filtrar canales de `@supabase/realtime-js` o suscripciones de Appwrite hacia `application` o `presentation`.
2. **Polyfill de URL compartido**: tanto `@supabase/supabase-js` (para endpoints `wss://` de Realtime) como `react-native-appwrite` requieren `react-native-url-polyfill/auto` cargado una sola vez en la entrada de infraestructura.
3. **Almacenamiento de sesión en React Native**: `@supabase/supabase-js` no dispone de `localStorage` en móvil; debe configurarse explícitamente un adaptador nativo (`expo-sqlite/kv-store` o `expo-secure-store`) con `detectSessionInUrl: false`.
4. **Fricción de `react-native-appwrite` con `expo-file-system`**: desde SDK 54+, las APIs clásicas pasaron a `expo-file-system/legacy`. Dado que Aura solo contempla mensajería de texto y catálogo predefinido (sin subida de archivos a Storage), se recomienda evaluar el SDK ligero `appwrite` (web/universal sobre `fetch` + WebSocket nativo de RN 0.86) o verificar la versión de `react-native-appwrite` con `npx expo-doctor` sin usar `--force` ni `--legacy-peer-deps`.
5. **Development Build vs Expo Go**: cualquier módulo nativo no incluido en Expo Go requerirá `npx expo run:android|ios` o `eas build --profile development`.

## Documentación adicional

- [AGENTS.md](./AGENTS.md): reglas permanentes de desarrollo y arquitectura.
- [docs/design-system.md](./docs/design-system.md): especificación del sistema de diseño **Amber Muse**.
- [docs/project-status.md](./docs/project-status.md): estado por fase, verificaciones ejecutadas y pendientes reales.
