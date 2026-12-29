import { expect, it } from 'vitest';
import { materialQuestions } from '../material-questions';
const lesson =
  'Water is a compound of oxygen and hydrogen.Plants absorb water through their roots.\nThe sun gives our planet heat and light.\nRivers carry fresh water to the ocean.';
it('joins wrapped lines and identifies definitions', () => {
  const result = materialQuestions(lesson.replace('oxygen', 'oxy-\ngen'), 'Mixed');
  expect(result).toHaveLength(4);
  expect(result[0]).toEqual({
    text: 'What is Water?',
    answer: 'a compound of oxygen and hydrogen.',
  });
});
it('keeps authored pairs intact and avoids duplicates', () => {
  expect(
    materialQuestions(
      'First? | Yes. Indeed.\nFirst? | Yes. Indeed.\nAn unanswered question here?',
      'Mixed'
    )
  ).toEqual([{ text: 'First?', answer: 'Yes. Indeed.' }]);
});
it('creates four distinct options from the material or reports a shortage', () => {
  expect(materialQuestions('Capital? | Delhi', 'Multiple choice')).toEqual([]);
  const items = materialQuestions(lesson, 'Multiple choice');
  expect(items).toHaveLength(4);
  for (const q of items) {
    expect(new Set(q.options).size).toBe(4);
    expect(q.options).toContain(q.answer);
  }
});

it('prefers a subject term over a longer preposition', () => {
  const [item] = materialQuestions('Plants absorb water through their roots.', 'Blanks');
  expect(item?.answer).toBe('Plants');
});
