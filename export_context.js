const fs = require('fs');
const path = require('path');

const OUTPUT_FILE = 'contexto_proyecto.md';
const ROOT_DIR = __dirname;
const IGNORE_DIRS = new Set([
    '.expo', '.git', '.gradle', '.next', '.opencode', '.tamagui', '.turbo',
    '.vscode', 'android', 'assets', 'build', 'builds', 'certs', 'coverage',
    'credentials', 'deriveddata', 'dist', 'ios', 'keys', 'node_modules', 'out',
    'pods', 'secrets', 'web-build',
]);
const IGNORE_FILES = new Set([
    OUTPUT_FILE.toLowerCase(), 'export_context.js', 'package-lock.json',
    'yarn.lock', 'pnpm-lock.yaml', 'bun.lock', 'bun.lockb',
]);
const ALLOWED_EXTENSIONS = new Set(['.js', '.jsx', '.ts', '.tsx', '.json', '.md']);
const SENSITIVE_EXTENSIONS = new Set([
    '.cer', '.crt', '.jks', '.key', '.keystore', '.mobileprovision',
    '.p12', '.p8', '.pem', '.pfx',
]);
const SENSITIVE_NAME = /(^|[._-])(api[-_.]?keys?|apikeys?|access[-_.]?keys?|secret|secrets|credential|credentials|password|passwords|token|tokens|private[-_.]?key|id_rsa|service[-_.]?account)([._-]|$)/i;
const SENSITIVE_CONTENT = /-----BEGIN [A-Z ]*PRIVATE KEY-----|(?:api[_-]?key|supabase[_-]?key|aws[_-]?(?:access|secret)[_-]?key|password|passwd|secret|client[_-]?secret|access[_-]?token|refresh[_-]?token)\s*[:=]\s*["']?(?!your\b|replace\b|example\b|placeholder\b|<)[A-Za-z0-9_./+=:-]{12,}/i;

function isSensitiveFile(item) {
    const lower = item.toLowerCase();
    if (lower === '.env.example') return false;
    if (lower === '.env' || lower.startsWith('.env.')) return true;
    if (SENSITIVE_EXTENSIONS.has(path.extname(lower))) return true;
    if (lower === 'google-services.json' || lower === 'google-services-info.plist') return true;
    return SENSITIVE_NAME.test(lower);
}

function buildContext(currentPath) {
    const items = fs.readdirSync(currentPath, { withFileTypes: true });

    for (const entry of items) {
        if (entry.isSymbolicLink()) continue;
        const item = entry.name;
        const itemPath = path.join(currentPath, item);
        const lower = item.toLowerCase();

        if (entry.isDirectory()) {
            if (!IGNORE_DIRS.has(lower) && !isSensitiveFile(item)) {
                buildContext(itemPath);
            }
            continue;
        }

        const isSafeEnvExample = lower === '.env.example';
        if (!entry.isFile() || IGNORE_FILES.has(lower) || isSensitiveFile(item)) continue;
        if (!ALLOWED_EXTENSIONS.has(path.extname(lower)) && lower !== '.gitignore' && !isSafeEnvExample) continue;

        try {
            const content = fs.readFileSync(itemPath, 'utf8');
            if (lower !== '.env.example' && SENSITIVE_CONTENT.test(content)) {
                console.warn(`Skipping possibly sensitive file: ${path.relative(ROOT_DIR, itemPath)}`);
                continue;
            }
            const relativePath = path.relative(ROOT_DIR, itemPath);
            const separator = '\n\n================================================\n';
            const fileHeader = `FILE: ${relativePath}\n================================================\n\n`;
            fs.appendFileSync(path.join(ROOT_DIR, OUTPUT_FILE), separator + fileHeader + content);
        } catch (error) {
            console.error(`Error reading ${itemPath}:`, error.message);
        }
    }
}

fs.writeFileSync(path.join(ROOT_DIR, OUTPUT_FILE), '# Aura project context\n');
console.log('Collecting source files...');
buildContext(ROOT_DIR);
console.log(`Project context written to ${OUTPUT_FILE}`);