# Estado del proyecto — Aura / Deber 6

Última actualización: cierre de registro Appwrite, pruebas de contratos y
documentación académica. Proyecto sobre Expo SDK 57 y React Native 0.86.

## Funcionalidad

- Dos roles: cliente y vendedor; el cliente abre conversaciones vinculadas a
  productos y ambos participantes envían y reciben mensajes.
- Autenticación, rutas por rol, historial persistente, contadores de no leídos,
  Presences/indicador de escritura, restauración y cierre de sesión.
- Supabase sigue siendo proveedor alternativo y conserva su flujo de registro.
- En Appwrite, el registro público no está habilitado. El login requiere una
  cuenta aprovisionada previamente; el CTA de crear cuenta muestra un aviso y
  el acceso directo a `/register` presenta la misma restricción. No se expone
  una clave administrativa en el cliente.
- La función Appwrite `aura-chat` con Presences y recibos de lectura está
  desplegada y operativa según reporte de la desarrolladora.

## Arquitectura y migración

Domain mantiene entidades/contratos y Application conserva casos de uso
independientes de proveedor. Data incluye adaptadores Supabase y Appwrite;
Infrastructure contiene la sesión y Realtime Appwrite; `src/di/` decide qué
implementación inyectar. Las pantallas y hooks de chat se conservaron: la
migración se realizó mediante repositorios, mapeadores, sesión y composición.

La selección se hace con `EXPO_PUBLIC_CHAT_PROVIDER=supabase|appwrite`. En
modo Appwrite la identidad principal y catálogo siguen en Supabase; el usuario
debe tener una cuenta Appwrite existente con identidad y rol emparejados. La
implementación de sesión Appwrite está limitada a Android. Revisa
[README.md](../README.md) para el inventario comparado con `v1.0-supabase`,
responsabilidades por capa y principios SOLID.

## Evidencia de pruebas

La desarrolladora reportó pruebas reales en **dos Android Development Build**:
login de cliente y vendedor, apertura de conversaciones por producto,
intercambio/persistencia Realtime, no leídos, indicador de escritura,
restauración y cierre de sesión. Son pruebas manuales reportadas, no resultados
de los tests automatizados ni verificaciones repetidas en este cierre.

Pruebas automatizadas incluidas:

- `tests/chat-contract.test.mjs`: casos de uso, contratos con dobles,
  validaciones, delegación, normalización, y propagación de errores.
- `functions/aura-chat/test/chat-handler.test.mjs`: pruebas unitarias de la
  función con dobles locales; no invocan recursos Appwrite.
- `npx tsc --noEmit` y `npx expo lint`: chequeos estáticos.

Resultado en este cierre: TypeScript **pass**, Expo lint **pass**, casos de uso
y contrato **5/5**, pruebas de `aura-chat` **20/20**, `git diff --check` **pass**
y `node --check export_context.js` **pass**. Expo Doctor quedó **20/21**: su
única observación es que React Native Directory marca `react-native-appwrite`
como no probado en New Architecture; no es una prueba de fallo en ejecución.
Expo lint imprimió únicamente los
nombres de variables del entorno que Expo carga; no se consultó ni imprimió
ningún valor de `.env`. Git emitió avisos de conversión LF/CRLF de Windows, no
errores de whitespace.

Los dobles y el typecheck aportan evidencia de compatibilidad de contrato, pero
no prueban equivalencia semántica completa entre implementaciones ni sustituyen
la prueba real en dispositivos.

## Checklist manual pendiente tras los cambios de registro

1. En un build Supabase, confirmar que «Crear cuenta» abre el formulario y que
   `/register` conserva el registro existente.
2. En un build Appwrite, confirmar el aviso en login y en navegación directa a
   `/register`, sin alterar el login.
3. En ambos builds, revisar legibilidad, VoiceOver/TalkBack y pantallas
   compactas.
4. Si se cambia la configuración EAS, confirmar qué valor de
   `EXPO_PUBLIC_CHAT_PROVIDER` quedó incorporado en el bundle.

No se ejecutaron builds, despliegues ni operaciones remotas que modifiquen
recursos; tampoco se instalaron dependencias.
