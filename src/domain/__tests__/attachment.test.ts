import { describe, expect, it } from 'vitest';
import { MAX_ATTACHMENT_BYTES, validateFile } from '../attachment';
import { PublicationDraftSchema } from '../notebook';

describe('anexos do caderno', () => {
  it.each([
    ['anotacoes.txt', 'text/plain', 'texto'],
    ['texto.docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'documento'],
    ['antigo.doc', 'application/msword', 'documento'],
    ['registro.xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'planilha'],
    ['dados.csv', 'text/csv', 'planilha'],
    ['artigo.pdf', 'application/pdf', 'pdf'],
    ['foto.JPG', 'image/jpeg', 'imagem'],
    ['celular.heic', '', 'imagem'],
    ['aula.pptx', '', 'apresentacao'],
    ['meditacao.mp3', 'audio/mpeg', 'audio'],
    ['sem-extensao', 'image/png', 'imagem'],
    ['desconhecido.xyz', 'application/octet-stream', 'outro'],
  ] as const)('aceita %s como %s', (name, type, kind) => {
    const r = validateFile({ name, type, size: 1000 });
    expect(r.ok && r.value).toBe(kind);
  });

  it.each(['instalador.exe', 'script.sh', 'pagina.html', 'macro.vbs'])('recusa %s', (name) => {
    const r = validateFile({ name, type: '', size: 1000 });
    expect(r.ok ? null : r.error.kind).toBe('tipo_bloqueado');
  });

  it('recusa arquivo acima do limite e arquivo vazio', () => {
    expect(validateFile({ name: 'a.pdf', type: '', size: MAX_ATTACHMENT_BYTES + 1 }).ok).toBe(false);
    expect(validateFile({ name: 'a.pdf', type: '', size: 0 }).ok).toBe(false);
  });

  it('publicação exige título e valida referências', () => {
    expect(PublicationDraftSchema.safeParse({ title: '', body: '', references: [] }).success).toBe(false);
    const bad = PublicationDraftSchema.safeParse({
      title: 'Leitura', body: '', references: [{ authors: 'Silva, A.', title: 'Livro', year: '20', source: '', url: 'javascript:alert(1)' }],
    });
    expect(bad.success).toBe(false);
    const good = PublicationDraftSchema.safeParse({
      title: 'Leitura', body: '', references: [{ authors: 'Silva, A.', title: 'Livro', year: '2020', source: 'Editora', url: 'https://exemplo.org' }],
    });
    expect(good.success).toBe(true);
  });
});
