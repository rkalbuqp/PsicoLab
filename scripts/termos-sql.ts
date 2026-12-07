/**
 * Gera o bloco SQL que registra as versões atuais dos termos (conteúdo + hash).
 * Uso: npx jiti scripts/termos-sql.ts  (colar numa nova migração ao mudar o texto).
 * O teste src/domain/__tests__/consent-migration.test.ts falha se o banco e o app divergirem.
 */
import { canonicalJson, hashTerm } from '../src/domain/consent';
import { TERMS } from '../src/domain/consent-texts';

const TAG = '$termo$';
const lines: string[] = [];
for (const term of Object.values(TERMS)) {
  const hash = await hashTerm(term);
  lines.push(
    `insert into termos (publico, versao, hash_sha256, conteudo, vigente_desde) values ('${term.audience}', '${term.version}', '${hash}',\n${TAG}${canonicalJson(term)}${TAG}::jsonb, '${term.effectiveFrom}');`,
  );
}
console.log(lines.join('\n'));
