import { describe, expect, it } from 'vitest';
import { BOARD_TEMPLATES } from '../board-templates';
import { BoardSnapshotSchema } from '../schema-board';

let n = 0;
const makeId = () => `id-${String(++n)}`;

describe('quadro', () => {
  it('todos os layouts geram quadros válidos', () => {
    for (const t of BOARD_TEMPLATES) {
      const built = t.build(makeId);
      expect(BoardSnapshotSchema.safeParse({ ...built, viewport: { x: 0, y: 0, zoom: 1 } }).success).toBe(true);
    }
  });
  it('recusa seta para caixa inexistente', () => {
    const r = BoardSnapshotSchema.safeParse({
      nodes: [],
      edges: [{ id: 'e', source: 'a', target: 'b', sourceHandle: null, targetHandle: null, label: '', direction: 'ida', dashed: false }],
      viewport: { x: 0, y: 0, zoom: 1 },
    });
    expect(r.success).toBe(false);
  });
  it('recusa dado desconhecido vindo do storage', () => {
    const raw: unknown = { nodes: 'x' };
    expect(BoardSnapshotSchema.safeParse(raw).success).toBe(false);
  });
});
