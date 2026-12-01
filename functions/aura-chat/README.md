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

### Publicar estado de escritura

La función toma el usuario del JWT y obtiene el otro participante de la
conversación autorizada. El cliente no envía IDs de participante ni permisos.

Solicitud:

```json
{
  "operation": "setTypingStatus",
  "conversationId": "ID de fila Appwrite",
  "presenceId": "ID único de Presence",
  "isTyping": true
}
```

La respuesta es `200` con `{"isTyping":true}` o `{"isTyping":false}`. Cada
Presence se limita a lectura por los dos participantes; solo el propietario
puede actualizarla o eliminarla. Al dejar de escribir se elimina y, si el
cliente se desconecta abruptamente, expira en diez segundos.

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
| Scopes de la clave efímera | `databases.read`, `databases.write`, `users.read`, `presences.read`, `presences.write` |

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

## Recibos de lectura y conteos de no leídos

Las operaciones están integradas en la función existente `aura-chat`; no crees
otra función. Mantén **Execute access = Users**. La identidad y el rol se
validan en servidor con el JWT de Appwrite y la etiqueta `client` o `seller`.

### Esquema incremental

Desde la raíz del repositorio, instala la dependencia administrativa si aún no
está disponible y ejecuta:

```powershell
npm install --prefix scripts --no-package-lock
node scripts/setup-appwrite-chat-reads.mjs
```

El script lee las variables Appwrite de `.env` al ejecutarlo. Verifica la base
`aura-db` y que `conversations` y `messages` conserven Row Security y permisos
de tabla vacíos. Solo crea o completa `chat_message_reads`; no altera esas
tablas existentes ni elimina recursos. Si encuentra una definición incompatible,
se detiene sin corregirla.

La tabla nueva contiene tres columnas varchar requeridas de 36 caracteres:
`user_id`, `message_id` y `conversation_id`. Activa Row Security y mantiene
vacíos los permisos de tabla. El índice único `unique_user_message` sobre
`(user_id,message_id)` junto con el ID determinista de la fila evita recibos
duplicados por usuario y mensaje. Los índices `user_idx`, `message_idx` y
`conversation_idx` respaldan las consultas. El script espera que las columnas
estén disponibles antes de crear índices, y que los índices estén disponibles
antes de terminar.

Cada recibo es visible únicamente para el usuario lector mediante
`Permission.read(Role.user(actorId))`. Los permisos de conversación y mensaje
se mantienen solo para sus participantes. Appwrite Realtime publica las nuevas
filas en el canal
`tablesdb.aura-db.tables.chat_message_reads.rows`, respetando los permisos.

### Contrato del adaptador

| Operación POST | Respuesta 200 |
| --- | --- |
| `{"operation":"listUnreadCounts"}` | `{"counts":[{"conversationId":"ID Appwrite","count":1}]}`. Solo mensajes entrantes sin recibo del actor, agrupados por conversación autorizada. Devuelve `{"counts":[]}` si es cero. |
| `{"operation":"markMessagesRead","messageIds":["ID Appwrite"]}` | `{"marked":1}`. Número de recibos nuevos. Admite hasta 100 IDs distintos y permite repetir el mismo lote. |

`markMessagesRead` valida el lote completo antes de escribir. Solo acepta
mensajes existentes enviados por el otro participante dentro de conversaciones
a las que pertenece el actor. Mensajes propios o inexistentes producen HTTP 400
con `{"error":"invalid_message_ids"}`; una conversación ajena produce HTTP 403
con `{"error":"conversation_access_denied"}`. Los IDs repetidos en un mismo
lote son inválidos; volver a enviar un lote anterior sí es idempotente. Las
inserciones ocurren en transacción; conflictos únicos concurrentes se resuelven
volviendo a consultar los recibos existentes.

`listUnreadCounts` pagina en servidor las conversaciones autorizadas, los
mensajes y los recibos del actor. Cuenta por ID de mensaje, excluye mensajes
propios y recibos de otros usuarios, y no usa timestamps del cliente.

### Actualizar el despliegue existente

No cambies los ajustes actuales ni crees otra función. En Appwrite Console,
conserva:

| Ajuste | Valor |
| --- | --- |
| Nombre e ID | `aura-chat` |
| Runtime | Node.js 22 (`node-22`) |
| Entrypoint | `index.mjs` |
| Build command | `npm install --omit=dev` |
| Variables manuales | `AURA_CHAT_DATABASE_ID=aura-db`; `AURA_CHAT_PRODUCTS_JSON` = contenido completo de `catalog-mapping.example.json` |
| Scopes de la clave dinámica | `databases.read`, `databases.write`, `users.read`, `presences.read`, `presences.write` |
| Execute access | `Users` |

`APPWRITE_FUNCTION_API_ENDPOINT`, `APPWRITE_FUNCTION_PROJECT_ID` y la clave
efímera `x-appwrite-key` son provistas por Appwrite. No configures una clave
administrativa permanente en la función.

Desde PowerShell, en la raíz, genera el paquete limpio y sube el archivo en
**Functions** > **aura-chat** > **Deployments** > **Create deployment**.
Mantiene solo el entrypoint y su manifiesto, excluyendo dependencias, secretos,
pruebas y archivos de configuración local:

```powershell
tar.exe -czf .\functions\aura-chat\aura-chat-deployment.tar.gz -C .\functions\aura-chat index.mjs package.json
```

Espera a que el despliegue aparezca como `active`; luego verifica ambas
operaciones antes de habilitar `EXPO_PUBLIC_APPWRITE_CHAT_READS=true` en el
cliente. Las pruebas locales se ejecutan sin Appwrite remoto ni `.env`:

```powershell
npm test --prefix functions/aura-chat
```

El indicador de escritura usa Presences de Appwrite con lectura por los dos
participantes de la conversación. Requiere que el proyecto tenga la API de
Presences y sus eventos Realtime disponibles.
