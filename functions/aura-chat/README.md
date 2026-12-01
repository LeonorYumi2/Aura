# Aura chat function

Función HTTP de Appwrite que abre conversaciones y envía mensajes con `node-appwrite@32.5.0`. Verifica `x-appwrite-user-jwt` y usa la clave efímera `x-appwrite-key` que Appwrite inyecta en cada ejecución. No requiere una API key persistente.

## Mapeo administrado

`catalog-mapping.example.json` contiene el valor completo para `AURA_CHAT_PRODUCTS_JSON`, en el formato que valida `index.mjs`: `sellerAppwriteUserId` global y ocho entradas `supabaseProductId`, `name`, `brand` e `imageKey`. Todos los productos usan el vendedor Appwrite `6b0e268e003540292d89`.

Correspondencia administrativa indicada: Supabase `sellerSupabaseId=01a60730-416c-4d5b-84bc-674eab1e9e29` → Appwrite `sellerAppwriteUserId=6b0e268e003540292d89`. La función solo consume el ID Appwrite; en ejecución comprueba que la cuenta exista, esté activa y tenga la etiqueta `seller`.

El catálogo sigue en Supabase. No se crean productos en Appwrite ni se fabrican IDs: cada `supabaseProductId` se guarda directamente como referencia externa en `conversations.product_id`. Para configurar la variable, copia el contenido completo del JSON de mapeo en Console; no es una credencial.

## Contrato para el adaptador móvil

Todas las solicitudes son `POST` JSON. La identidad se toma del contexto autenticado de Appwrite, no del body.

### Crear o recuperar conversación

Solicitud:

```json
{
  "operation": "createOrGetConversation",
  "productId": "07386b03-e839-4c96-9a3d-c08afc33d6f6"
}
```

Respuesta `201` al crear; `200` al recuperar una existente:

```json
{
  "conversation": {
    "id": "ID de fila Appwrite",
    "productId": "UUID original del producto en Supabase",
    "clientId": "ID Appwrite del cliente autenticado",
    "sellerId": "6b0e268e003540292d89",
    "productName": "Acqua di Giò",
    "productBrand": "Giorgio Armani",
    "productImageKey": "acqua-di-gio",
    "clientName": "Nombre del cliente",
    "sellerName": "Nombre del vendedor",
    "updatedAt": "Fecha ISO-8601"
  }
}
```

### Enviar mensaje

Solicitud:

```json
{
  "operation": "sendMessage",
  "conversationId": "ID de fila Appwrite",
  "content": "Mensaje de 1 a 2000 caracteres"
}
```

Respuesta `201`:

```json
{
  "message": {
    "id": "ID de fila Appwrite",
    "conversationId": "ID de fila Appwrite",
    "senderId": "ID Appwrite del usuario autenticado",
    "content": "Mensaje de 1 a 2000 caracteres",
    "createdAt": "Fecha ISO-8601"
  }
}
```

Los errores usan `{ "error": "<code>" }` con estado HTTP apropiado. Los códigos de validación/autorización incluyen `unauthenticated`, `role_not_authorized`, `product_not_found`, `conversation_not_found`, `conversation_access_denied`, `invalid_message_content` y `table_security_misconfigured`. Nunca envíes `clientId`, `sellerId`, roles o metadatos como fuente de autoridad.

La función asigna a conversaciones y mensajes únicamente permisos de lectura para ambos participantes. Actualiza el mensaje y `updated_at` en una transacción, verifica Row Security y permisos de tabla vacíos, y usa el índice único de conversación para deduplicar.

## Pruebas locales

Desde la raíz del repositorio:

```powershell
npm install --prefix functions/aura-chat --no-package-lock
npm test --prefix functions/aura-chat
```

Las pruebas usan dobles locales; no leen `.env`, llaman servicios ni crean recursos remotos.

## Configuración y despliegue desde Appwrite Console

Antes del despliegue, prepara `aura-db`, las tablas `conversations` y `messages`, Row Security y el índice único compuesto mediante `scripts/setup-appwrite.mjs`.

Configura la función:

| Ajuste | Valor |
| --- | --- |
| Nombre | `aura-chat` |
| ID | `aura-chat` |
| Runtime | Node.js 22 (`node-22`) |
| Entrypoint | `index.mjs` |
| Build command | `npm install --omit=dev` |
| Execute access | `users` para invocación autenticada por SDK |
| Scopes de la clave efímera | `databases.read`, `databases.write`, `users.read` |

Variables manuales:

| Variable | Valor |
| --- | --- |
| `AURA_CHAT_DATABASE_ID` | `aura-db` |
| `AURA_CHAT_PRODUCTS_JSON` | Contenido completo de `catalog-mapping.example.json` |

Appwrite inyecta `APPWRITE_FUNCTION_API_ENDPOINT`, `APPWRITE_FUNCTION_PROJECT_ID` y `x-appwrite-key`. No configures `APPWRITE_FUNCTION_API_KEY` ni incluyas claves administrativas en variables del proyecto móvil.

Desde PowerShell, en la raíz del repositorio, genera el paquete que contiene únicamente el entrypoint y el manifiesto, sin `node_modules`, `.env` ni datos de catálogo:

```powershell
tar.exe -czf .\functions\aura-chat\aura-chat-deployment.tar.gz -C .\functions\aura-chat index.mjs package.json
```

En Appwrite Console abre **Functions** > **aura-chat** > **Deployments** > **Create deployment**, sube `functions\aura-chat\aura-chat-deployment.tar.gz` y espera el estado `active`. Si se invoca por dominio HTTP, configura Execute access como `Any` según la guía de Appwrite; el handler sigue exigiendo JWT válido y etiqueta autorizada.
