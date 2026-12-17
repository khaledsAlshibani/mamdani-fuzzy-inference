import { stripTypeScriptTypes } from 'node:module';
import { cp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { basename, join } from 'node:path';

const root = fileURLToPath(new URL('..', import.meta.url));
const dist = join(root, 'dist');

async function emit(sourceDir, outputDir) {
  await mkdir(outputDir, { recursive: true });
  for (const entry of await readdir(sourceDir, { withFileTypes: true })) {
    const source = join(sourceDir, entry.name);
    if (entry.isDirectory()) {
      await emit(source, join(outputDir, entry.name));
    } else if (entry.name.endsWith('.ts')) {
      const code = stripTypeScriptTypes(await readFile(source, 'utf8'), { mode: 'strip' });
      const browserCode = code
        .replace(/(from\s+['"]\.\.?\/[^'"]+)\.ts(['"])/g, '$1.js$2')
        .replace(/(from\s+['"]\.\.?\/[^'"]+\.json)(['"])\s+with\s*\{\s*type:\s*['"]json['"]\s*\}/g, '$1.js$2');
      await writeFile(join(outputDir, basename(entry.name, '.ts') + '.js'), browserCode);
    } else if (entry.name.endsWith('.json')) {
      const json = await readFile(source, 'utf8');
      await writeFile(join(outputDir, entry.name + '.js'), `export default ${json.trimEnd()};\n`);
    } else {
      await cp(source, join(outputDir, entry.name));
    }
  }
}

await rm(dist, { recursive: true, force: true });
await emit(join(root, 'src'), join(dist, 'src'));
await cp(join(root, 'index.html'), join(dist, 'index.html'));
console.log('Built dist/');
