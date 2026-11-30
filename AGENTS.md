This is an Expo/React Native mobile application (**Aura**). Prioritize mobile-first patterns, performance, visual craft, and cross-platform compatibility.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json` (currently **SDK 57** / React Native 0.86).
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

- **Never** use `--force` or `--legacy-peer-deps` to mask dependency incompatibilities.
- Run `npx expo lint`, `npx tsc --noEmit`, and `npx expo-doctor` before declaring any task done.
- Never claim a manual or device test was performed if it was not actually executed.

## Clean Architecture & SOLID Rules

Project structure under `src/`:

- `src/app/` — **Expo Router** routes and navigators (`_layout.tsx`) only. Keep non-route code outside `src/app/`; route files must stay thin and delegate UI to `src/features/*/presentation/`.
- `src/features/<feature>/` — organized into `domain`, `application`, `data`, and `presentation` only as needed (do not create empty placeholder files or speculative abstractions):
  - `domain`: pure TypeScript entities, value types, and repository interfaces. Zero imports from React, React Native, Expo, or external SDKs.
  - `application`: use cases depending exclusively on `domain` contracts.
  - `data`: repository implementations encapsulating external SDKs (Supabase first, Appwrite migration later). Never leak Supabase/Appwrite types outside `data` or `infrastructure`.
  - `presentation`: screens, hooks, and view components consuming use cases wired through `src/di/`.
- `src/shared/theme/` & `src/shared/ui/` — centralized **Amber Muse** tokens and reusable UI primitives (`AuraText`, `Button`, `TextField`, `Surface`, `Screen`, `FloatingPillBar`). Keep `src/shared/theme/tokens.ts` and `src/global.css` synchronized.
- `src/infrastructure/` — shared SDK client factories and platform adapters.
- `src/di/` — dependency injection container / factories binding `domain` contracts to `data` implementations.

## Scope & Product Boundaries

- Two roles only: **Cliente** (`Inicio`, `Explorar`, `Chats`, `Perfil`) and **Vendedor** (`Panel`, `Productos`, `Consultas`, `Perfil`).
- Scope is strictly limited to 8 fragrances across 4 olfactory families, authentication, catalog discovery, role dashboards, profile, conversation history, and product-contextualized real-time text chat.
- Do **not** add payments, shopping cart, orders, chatbots, fake sessions, or unrequested features.

## Design System Rules (Amber Muse)

- Consume semantic tokens from `@/shared/theme` or Uniwind theme classes from `src/global.css`; do not hardcode arbitrary hex values in feature screens.
- Pair `Cormorant Garamond` strictly for editorial display/headlines and `Plus Jakarta Sans` for UI, body copy, labels, and controls.
- Use `lucide-react-native` for icons; never use emojis as UI iconography.
- Avoid pure white (`#FFFFFF`) full-screen backgrounds, pure black shadows, purposeless gradients, and generic template layouts.
- Hide `FloatingPillBar` in authentication routes (`(auth)`) and inside active conversation screens (`chat/[conversationId]`). Always respect Android/iOS safe area insets (`usePillBarInset` / `Screen`).

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.tsx` files define navigators.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## Building with EAS & Native Config

- Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`). Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise. Docs: https://docs.expo.dev/eas/index.md
- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md
