/**
 * Hook resolusi Node untuk skrip dev yang memuat kode src/ apa adanya: alias `@/`, impor tanpa
 * ekstensi (.ts atau /index.ts), dan paket `server-only` (hanya penanda bundler) diganti modul kosong.
 */
import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const SRC = path.resolve(import.meta.dirname, '..', '..', 'src');
const isFile = (file) => existsSync(file) && statSync(file).isFile();

function withExtension(base) {
  for (const candidate of [base, `${base}.ts`, path.join(base, 'index.ts')]) {
    if (isFile(candidate)) return pathToFileURL(candidate).href;
  }
  return null;
}

/** Impor JSON tanpa atribut (gaya bundler) dibaca sebagai JSON. */
export async function load(url, context, next) {
  if (url.endsWith('.json')) return next(url, { ...context, importAttributes: { type: 'json' } });
  if (url.startsWith('file:') && url.endsWith('.ts') && fileURLToPath(url).startsWith(SRC)) {
    // Dikompilasi dengan TypeScript agar impor tipe tanpa `import type` ikut terbuang, seperti di bundler.
    const { default: ts } = await import('typescript');
    const source = readFileSync(fileURLToPath(url), 'utf8');
    const { outputText } = ts.transpileModule(source, {
      fileName: fileURLToPath(url),
      compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.Preserve },
    });
    return { format: 'module', source: outputText, shortCircuit: true };
  }
  return next(url, context);
}

export async function resolve(specifier, context, next) {
  if (specifier === 'server-only') return { url: 'data:text/javascript,', shortCircuit: true };
  let base = null;
  if (specifier.startsWith('@/')) base = path.join(SRC, specifier.slice(2));
  else if (specifier.startsWith('.') && context.parentURL?.startsWith('file:')) {
    base = path.resolve(path.dirname(fileURLToPath(context.parentURL)), specifier);
  }
  if (base) {
    const url = withExtension(base);
    if (url) return { url, shortCircuit: true };
  }
  return next(specifier, context);
}
