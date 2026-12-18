import { readdirSync, readFileSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

const repositoryRoot = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../..'
);

function collectTsFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = resolve(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...collectTsFiles(full));
    } else if (entry.isFile() && entry.name.endsWith('.ts')) {
      out.push(relative(repositoryRoot, full).replaceAll('\\', '/'));
    }
  }
  return out.sort();
}

const runtimeFiles = [
  ...collectTsFiles(resolve(repositoryRoot, 'api')),
  ...collectTsFiles(resolve(repositoryRoot, 'server')),
];

describe('Vercel Function runtime imports', () => {
  it.each(runtimeFiles)(
    '%s uses Node-resolvable relative specifiers',
    (file) => {
      const source = readFileSync(resolve(repositoryRoot, file), 'utf8');
      const relativeSpecifiers = [
        ...source.matchAll(/from\s+['"](\.{1,2}\/[^'"]+)['"]/g),
      ].map((match) => match[1]);

      for (const specifier of relativeSpecifiers) {
        expect(specifier).toMatch(/\.(?:js|json)$/);
      }
    }
  );

  it('loads the checked-in JSON corpus with a native ESM import attribute', () => {
    const source = readFileSync(
      resolve(repositoryRoot, 'server/role-fit/evidence.ts'),
      'utf8'
    );

    expect(source).toMatch(
      /approved-claims\.json'\s+with\s+\{\s*type:\s*'json'/
    );
  });
});
