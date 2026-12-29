import { expect, it } from 'vitest';
import { PaperSchema } from '@/src/lib/zod-schemas';
import { quickPaper, subjects } from '../quick-paper';
import { resolvePaperForSet } from '../paper-engine';

it.each(subjects)('generates editable %s sets with consistent marks and answers', subject => {
  for (const grade of [8, 9, 10]) {
    const paper = PaperSchema.parse(quickPaper({
      subject, grade, board:'CBSE', school:'', title:'Practice', duration:60,
      counts:[10,10,10], seed:0
    }));
    expect(paper.blueprintSnapshot.totalMarks).toBe(80);
    for (const set of paper.sets) {
      const sections = resolvePaperForSet(paper,set.code);
      for (const section of sections) {
        expect(new Set(section.questions.map(q=>q.text)).size).toBe(10);
        for (const q of section.questions) {
          if (q.type === 'mcq') {
            expect(new Set(q.resolvedOptions).size).toBe(4);
            expect(q.resolvedOptions).toContain(q.answer);
          }
        }
      }
    }
  }
});
