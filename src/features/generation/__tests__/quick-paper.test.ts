import { expect, it } from 'vitest';
import { PaperSchema } from '@/src/lib/zod-schemas';
import { quickPaper, preset } from '../quick-paper';
import { topics } from '../syllabus';
import { fromNotes } from '../exercises';
import { resolvePaperForSet } from '../paper-engine';

it('makes balanced papers for every grade and board family', () => {
  for (let grade = 1; grade <= 12; grade++)
    for (const board of ['CBSE', 'ICSE', 'Maharashtra']) {
      const subject = 'Mathematics';
      const rows = preset(board, grade, subject, true);
      const sources = topics(subject, grade)
        .slice(0, 3)
        .map((name) => ({ name }));
      const { paper, missing } = quickPaper({ grade, subject, board, rows, sources, seed: 0 });
      expect(missing).toBe(0);
      PaperSchema.parse(paper);
      expect(paper.blueprintSnapshot.totalMarks).toBe(
        rows.reduce((sum, r) => sum + r.attempt * r.points, 0)
      );
      for (const set of paper.sets)
        for (const sec of resolvePaperForSet(paper, set.code)) {
          for (const q of sec.questions) {
            expect(sources.map((x) => x.name)).toContain(q.topic);
            if (q.options) {
              expect(new Set(q.options).size).toBe(4);
              expect(q.resolvedOptions).toContain(q.answer);
            }
          }
        }
    }
});
it('keeps custom chapters isolated and reports shortages', () => {
  const sources = [
    { name: 'Cities', items: fromNotes('Capital of Japan? | Tokyo\nCapital of Japan? | Tokyo') },
  ];
  const { paper, missing } = quickPaper({
    grade: 7,
    subject: 'World studies',
    board: 'Kerala',
    rows: [{ count: 3, attempt: 3, points: 1 }],
    sources,
    seed: 0,
  });
  expect(missing).toBe(2);
  expect(paper.sections[0]?.questions[0]?.answer).toBe('Tokyo');
  expect(paper.blueprintSnapshot.header.boardLabel).toBe('Kerala');
});
