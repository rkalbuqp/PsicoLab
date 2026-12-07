import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath, URL } from 'node:url';
import { describe, expect, it } from 'vitest';
import { hashTerm } from '../consent';
import { TERMS } from '../consent-texts';

const dir = fileURLToPath(new URL('../../../supabase/migrations/', import.meta.url));
const migrations = readdirSync(dir).filter((f) => f.endsWith('.sql')).map((f) => readFileSync(dir + f, 'utf8')).join('\n');

describe('termos no banco', () => {
  it.each(Object.values(TERMS))('a versão $version do termo ($audience) está publicada com o mesmo hash', async (term) => {
    const hash = await hashTerm(term);
    expect(migrations).toContain(`('${term.audience}', '${term.version}', '${hash}'`);
  });
});
