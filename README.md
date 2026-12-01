# Aura — Deber 6

Aplicación Expo / React Native para consultas de clientes a vendedores sobre
productos concretos. El chat admite Supabase Realtime y Appwrite Realtime,
seleccionados en composición, con UI **Amber Muse**.

## Funcionalidad y estado

- **Cliente:** explora fragancias, abre una conversación vinculada a un producto,
  envía mensajes y consulta conversaciones y mensajes no leídos.
- **Vendedor:** consulta sus conversaciones y responde al cliente.
- **Chat:** mensajes persistentes, actualización Realtime, indicador de escritura,
  estado de conexión, carga, vacío y error.
- **Autenticación:** roles cliente/vendedor, rutas privadas, restauración y cierre
  de sesión.
- **Registro:** disponible en Supabase para clientes. En modo Appwrite el alta
  pública se reemplaza por un aviso; las cuentas deben estar habilitadas antes
  por un administrador. No hay clave administrativa en el cliente.

La desarrolladora reporta pruebas reales satisfactorias en **dos Android**:
login de ambos roles, conversación por producto, mensajes Realtime persistidos,
no leídos, escritura, restauración y logout. Esta es evidencia manual reportada,
no una prueba de dispositivo ejecutada por cada comando de este repositorio.

## Capas y dirección de dependencias

La estructura real es Clean Architecture por funcionalidad:

```text
src/
  app/                 Rutas Expo Router y guardas por rol
  features/
    auth/
    products/
    chat/
      domain/
      application/
      data/
      presentation/
  infrastructure/      Clientes, sesión y transportes externos
  di/                  Selección y composición de implementaciones
  shared/              Amber Muse y controles reutilizables
```

| Capa | Responsabilidad en Aura |
|---|---|
| **Domain** | Entidades, errores y contratos `ChatRepository`, `ChatActivityRepository`, `AuthRepository` y repositorios de productos. No importa React, Expo, Supabase ni Appwrite. |
| **Application** | Casos de uso: normaliza entradas, valida IDs/mensajes y orquesta contratos. No conoce proveedores. |
| **Data** | Implementa contratos, traduce filas/entidades, gestiona consultas y suscripciones de cada backend. |
| **Presentation** | Hooks, pantallas y componentes; expresa estados de chat y autenticación sin construir clientes SDK. |
| **Infrastructure** | Inicializa clientes, mantiene la sesión Appwrite y encapsula Realtime. |
| **DI** | `src/di/chat.ts` selecciona repositorios y entrega casos de uso; `src/di/auth.ts` compone la autenticación. |

Dirección prevista: `Presentation → Application → Domain`; `Data` implementa
abstracciones de Domain y `Infrastructure/DI` conectan detalles externos.
`src/app/` es navegación, no una capa de negocio.

## SOLID: ejemplos y límites

- **SRP:** `createChatUseCases` (`src/features/chat/application/chat-use-cases.ts`)
  valida y delega operaciones del chat; los SDK se mantienen en Data.
- **OCP:** `ChatRepository` (`src/features/chat/domain/chat.ts`) permite
  implementaciones Supabase y Appwrite sin cambiar los casos de uso.
- **LSP:** ambas clases declaran `implements ChatRepository` y el typecheck valida
  la forma estructural. Las pruebas nuevas sustituyen el contrato por dobles;
  **eso no demuestra equivalencia semántica completa ni prueba Liskov por sí solo**.
- **ISP:** `ChatRepository` y `ChatActivityRepository` separan mensajería de
  actividad; Appwrite los implementa en repositorios separados.
- **DIP:** `createChatUseCases(repository: ChatRepository)` depende del contrato,
  y `src/di/chat.ts` inyecta la implementación elegida.

## Proveedores y configuración

Configurar `EXPO_PUBLIC_CHAT_PROVIDER` en `.env` local o en el entorno de Expo:

```dotenv
EXPO_PUBLIC_CHAT_PROVIDER=supabase
```

Valores admitidos:

| Valor | Comportamiento |
|---|---|
| `supabase` (predeterminado) | Supabase Auth, catálogo y chat Supabase Realtime. |
| `appwrite` | La sesión se autentica en Supabase y se empareja con una cuenta Appwrite existente; catálogo e identidad de Aura siguen teniendo dependencia Supabase, mientras chat, persistencia, Realtime y Presences usan Appwrite. |

La selección se hace al cargar el bundle, no es un selector en la UI. Al cambiar
el valor en EAS, actualiza el entorno del perfil y genera/distribuye un bundle
con esa configuración. Appwrite requiere endpoint/proyecto configurados,
cuentas habilitadas con correo y rol coincidentes y la función `aura-chat`
operativa. Su sesión nativa está limitada a Android en la implementación actual.
Los recibos Appwrite requieren además habilitar `EXPO_PUBLIC_APPWRITE_CHAT_READS`
tras configurar la tabla y la función. Consulta
[functions/aura-chat/README.md](./functions/aura-chat/README.md).

`APPWRITE_API_KEY` es solo para scripts administrativos locales y no debe
prefijarse con `EXPO_PUBLIC_`, incluirse en el bundle ni compartirse. El
`.env.example` contiene placeholders, no credenciales.

## Migración desde `v1.0-supabase`

La migración cambió la composición y los adaptadores, no reconstruyó el flujo de
pantallas.

**Conservados** (contratos, casos de uso y UI):

- `src/features/chat/domain/chat.ts`
- `src/features/chat/domain/chat-activity.ts`
- `src/features/chat/application/chat-use-cases.ts`
- `src/features/chat/application/chat-activity-use-cases.ts`
- `src/features/chat/presentation/use-chat.ts`
- `src/features/chat/presentation/chat-route-screens.tsx`
- Las vistas de bandeja e hilo en `src/features/chat/presentation/`

**Añadidos para Appwrite** (comparación con la etiqueta):

- `src/di/chat-provider.ts`
- `src/features/auth/data/with-appwrite-chat-session.ts`
- `src/features/chat/data/appwrite-chat-activity-repository.ts`
- `src/features/chat/data/appwrite-chat-gateway.ts`
- `src/features/chat/data/appwrite-chat-mappers.ts`
- `src/features/chat/data/appwrite-chat-repository.ts`
- `src/infrastructure/appwrite-chat-session.ts`
- `src/infrastructure/appwrite-realtime.ts`
- `scripts/setup-appwrite-chat-reads.mjs`
- `eas.json`

**Añadidos en el cierre actual:**

- `src/features/auth/presentation/registration-access-notice.tsx`
- `tests/chat-contract.test.mjs`

**Modificados** para integración, dependencias y servidor:

- `app.json`, `src/di/auth.ts`, `src/di/chat.ts`
- `src/app/(auth)/login.tsx`, `src/app/(auth)/register.tsx`
- `src/features/auth/presentation/auth-form-screen.tsx`
- `src/features/auth/presentation/login-screen.tsx`
- `src/features/chat/data/appwrite-chat-activity-repository.ts`
- `src/infrastructure/appwrite-realtime.ts`
- `functions/aura-chat/index.mjs` y `functions/aura-chat/test/chat-handler.test.mjs`
- `functions/aura-chat/README.md`
- `package.json`, `package-lock.json`, `.env.example`, `docs/project-status.md`

`export_context.js` omite `.env*` (salvo el ejemplo seguro), nombres y
contenidos que parecen credenciales, dependencias, carpetas de build y binarios;
no se ejecutó durante esta tarea.

La selección cambia los repositorios inyectados. Supabase publica cambios de
filas y Broadcast; Appwrite usa TablesDB/Realtime, una función autenticada para
operaciones autorizadas y Presences. Los mapeadores adaptan IDs y filas al
mismo modelo del dominio. El catálogo no se migró.

## Development Build y APK Preview

Los perfiles están en `eas.json`:

- **Development Build:** instala `expo-dev-client`, distribución interna y
  conexión al servidor Metro; incluye módulos nativos para desarrollar.
- **Preview APK:** perfil interno `preview` con `android.buildType: "apk"`;
  produce una app instalable sin depender de Metro para su uso normal. Usa el
  entorno EAS `preview`, distinto de `development`.

No son sinónimos: el perfil, las variables del bundle y el método de iteración
son distintos. Expo Router 57 y el Development Build están descritos en la
[documentación de SDK 57](https://docs.expo.dev/versions/v57.0.0/sdk/router.md)
y la [guía de Development Builds](https://docs.expo.dev/develop/development-builds/introduction.md).

## Pruebas y evidencia

| Tipo | Comando/evidencia | Alcance |
|---|---|---|
| Unitarias y de contrato de casos de uso | `node --test tests/chat-contract.test.mjs` | Dobles, validación, delegación, binding, propagación de errores y normalización de mapeadores. No sustituye una prueba de backend real. |
| Unitarias del handler Appwrite | `node --test functions/aura-chat/test/chat-handler.test.mjs` | Función y autorización con dobles locales; no invoca Appwrite. |
| Estáticas | `npx tsc --noEmit`; `npx expo lint` | Compatibilidad de tipos y reglas de estilo. |
| Diagnóstico Expo | `npx expo-doctor` | 20/21; React Native Directory marca `react-native-appwrite` como no probado en New Architecture. Es estado de metadatos, no prueba de fallo; considerar junto con la prueba Android reportada. |
| Integración manual reportada | Dos dispositivos Android Development Build | Flujo completo cliente/vendedor, mensajes, no leídos, Presences, persistencia y sesión; reportado por la desarrolladora, no ejecutado por estos tests automatizados. |

## Comandos

```bash
npx expo start
npx tsc --noEmit
npx expo lint
node --test tests/chat-contract.test.mjs
node --test functions/aura-chat/test/chat-handler.test.mjs
```

Ver también [docs/project-status.md](./docs/project-status.md),
[docs/design-system.md](./docs/design-system.md) y
[AGENTS.md](./AGENTS.md).
