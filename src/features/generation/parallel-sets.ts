import type { PaperQuestion, PaperSection, PaperSet } from '@/src/lib/zod-schemas';
function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function shuffleWithRng<T>(items: T[], rng: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = copy[i]!;
    copy[i] = copy[j]!;
    copy[j] = tmp;
  }
  return copy;
}

export function generateParallelSets(sections: PaperSection[], seed = 2026): PaperSet[] {
  const codes: Array<'A' | 'B' | 'C'> = ['A', 'B', 'C'];

  return codes.map((code, idx) => {
    const rng = seededRandom(seed + idx * 997);
    const questionOrderBySection: Record<string, string[]> = {};
    const optionOrderByQuestion: Record<string, number[]> = {};

    for (const sec of sections) {
      // Group each primary question with its OR alternative so pairs move together
      const groups: PaperQuestion[][] = [];
      for (const q of sec.questions) {
        if (q.alternativeToId) {
          const hostGroup = groups.find((g) => g[0]?.paperQuestionId === q.alternativeToId);
          if (hostGroup) hostGroup.push(q);
          else groups.push([q]);
        } else {
          groups.push([q]);
        }
      }

      const orderedGroups = code === 'A' ? groups : shuffleWithRng(groups, rng);
      questionOrderBySection[sec.id] = orderedGroups.flatMap((g) =>
        g.map((q) => q.paperQuestionId)
      );

      for (const q of sec.questions) {
        if (q.options && q.options.length === 4) {
          optionOrderByQuestion[q.paperQuestionId] =
            code === 'A' ? [0, 1, 2, 3] : shuffleWithRng([0, 1, 2, 3], rng);
        }
      }
    }

    return {
      code,
      questionOrderBySection,
      optionOrderByQuestion,
    };
  });
}
