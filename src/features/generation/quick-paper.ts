import { createBlankBlueprint } from '../blueprint/blueprint-engine';
import { generateParallelSets } from './paper-engine';
import { generateId } from '@/src/lib/utils';
import type { PaperRecord, PaperSection, BoardType } from '@/src/lib/zod-schemas';

export const subjects = ['Mathematics', 'Science', 'English'] as const;
export const patterns = ['Multiple choice', 'Short answer', 'Long answer'];
export const marks = [1, 2, 5];
export interface Setup {
  subject: (typeof subjects)[number];
  grade: number;
  board: BoardType;
  title: string;
  school: string;
  duration: number;
  counts: number[];
  seed: number;
}

const verbs = [
  ['write', 'writes', 'wrote', 'written', 'a poem'],
  ['draw', 'draws', 'drew', 'drawn', 'a map'],
  ['make', 'makes', 'made', 'made', 'a kite'],
  ['take', 'takes', 'took', 'taken', 'a photograph'],
  ['buy', 'buys', 'bought', 'bought', 'a notebook'],
  ['build', 'builds', 'built', 'built', 'a model'],
  ['choose', 'chooses', 'chose', 'chosen', 'a book'],
  ['sing', 'sings', 'sang', 'sung', 'a song'],
  ['eat', 'eats', 'ate', 'eaten', 'an apple'],
  ['bring', 'brings', 'brought', 'brought', 'a gift'],
] as const;
const names = ['Mira', 'Dev', 'Asha', 'Anil', 'Sara', 'Rahul', 'Riya', 'Aman', 'Kabir', 'Tara'];

function exercise(s: Setup, k: number, i: number) {
  const n = 2 + i + 3 * k + (s.seed % 17),
    b = 3 + ((i + s.seed) % 5);
  function choice(text: string, value: number | string, others: (number | string)[]) {
    const answer = String(value),
      options = others.map(String);
    options.splice((i * 3 + s.seed + 1) % 4, 0, answer);
    return { text, answer, options };
  }
  if (s.subject === 'English') {
    const [base, present, past, part, obj] = verbs[(i + s.seed + k * 3) % 10]!;
    const name = names[(i + s.seed * 3) % 10]!;
    if (k === 0)
      return choice(`Every Friday, ${name} ___ ${obj}. Choose the correct verb.`, present, [
        base,
        past,
        'is ' + base,
      ]);
    if (k === 1)
      return {
        text: `Rewrite “${name} ${present} ${obj}” in the simple past and the simple future.`,
        answer: `${name} ${past} ${obj}. ${name} will ${base} ${obj}.`,
      };
    return {
      text: `Change “${name} ${past} ${obj}” to the passive voice. Explain the new subject, tense, auxiliary and verb form.`,
      answer: `${obj[0]!.toUpperCase() + obj.slice(1)} was ${part} by ${name}. The object becomes the subject. The simple past is retained using the singular auxiliary “was” and the past participle “${part}”.`,
    };
  }
  if (s.subject === 'Science') {
    if (k === 0)
      return choice(`A cyclist covers ${n * b} m in ${b} s. What is the average speed in m/s?`, n, [
        n + 1,
        n * b,
        n + 3,
      ]);
    if (k === 1)
      return {
        text: `A pump moves ${n * b} L of water in ${b} minutes. Find its flow rate and the volume moved in 10 minutes at this rate.`,
        answer: `Rate = ${n * b} / ${b} = ${n} L/min. Volume = ${n * 10} L.`,
      };
    return {
      text: `A train travels ${n * b} km in ${b} hours, stops for 30 minutes and travels another ${n * 2} km in 2 hours. Calculate the average speed including the stop and explain how the stop affects it.`,
      answer: `Total distance = ${n * (b + 2)} km. Time = ${b + 2.5} h. Average speed = ${((n * (b + 2)) / (b + 2.5)).toFixed(2)} km/h (rounded). Without the stop it is ${n} km/h. The stop increases time without adding distance.`,
    };
  }
  if (k === 0) {
    if (i === 2 && s.grade >= 9)
      return choice(`What is the slope of the line y = ${b}x + ${n + 10}?`, b, [-b, n + 10, 0]);
    if (i % 5 === 3)
      return choice(`Find the mean of ${n - 2}, ${n}, and ${n + 2}.`, n, [n - 2, n + 2, 3 * n]);
    if (i % 5 === 4)
      return choice(`A square has area ${n * n} cm². What is its perimeter in cm?`, 4 * n, [
        n,
        2 * n,
        n * n + 1,
      ]);
    if (s.grade === 10 && i % 2 === 0)
      return choice(`If ${n} is a zero of p(x) = x² − ${n + b}x + k, find k.`, n * b, [
        n * b + 1,
        -n * b,
        n + b,
      ]);
    return choice(`Solve for x if ${b}x + ${n} = ${n * b + n}.`, n, [n + 2, n - 1, n + 1]);
  }
  if (k === 1) {
    if (i === 1)
      return {
        text: `The angles of a triangle are x, 2x and ${b}x. Find the angles and explain your calculation.`,
        answer: `The sum is 180 degrees. x = 180/${3 + b}, so the angles in degrees are 180/${3 + b}, 360/${3 + b} and ${180 * b}/${3 + b}.`,
      };
    if (i % 5 === 2)
      return {
        text: `A shirt priced at Rs ${100 * n} is discounted by ${5 * b}%. Find the discount and selling price.`,
        answer: `Discount = Rs ${n * 5 * b}. Selling price = Rs ${n * (100 - 5 * b)}.`,
      };
    if (i % 5 === 3)
      return {
        text: `A bag contains ${n} blue and ${b} red balls. Find the probabilities of drawing each colour at random.`,
        answer: `Blue: ${n}/${n + b}. Red: ${b}/${n + b}.`,
      };
    if (i % 5 === 4)
      return {
        text: `Find the area of a circle of radius ${7 * n} cm. Use pi = 22/7.`,
        answer: `Area = pi × radius² = ${154 * n * n} square cm.`,
      };
    if (s.grade >= 9)
      return {
        text: `Factorise x² + ${n + b}x + ${n * b} by splitting the middle term.`,
        answer: `x² + ${n}x + ${b}x + ${n * b} = (x + ${n})(x + ${b}).`,
      };
    return {
      text: `Solve ${b}(x − ${n}) = ${n * b}. Show your working.`,
      answer: `Divide by ${b} to obtain x − ${n} = ${n}. Hence x = ${n * 2}.`,
    };
  }
  return {
    text: `A rectangular garden has perimeter ${4 * n + 2 * b} m. Its length exceeds its width by ${b} m. Form an equation, find both dimensions and calculate the cost of planting grass at Rs 12 per square metre.`,
    answer: `Let width be w. Then 2(w + w + ${b}) = ${4 * n + 2 * b}. Width = ${n} m, length = ${n + b} m. Area = ${n * (n + b)} square metres. Cost = Rs ${12 * n * (n + b)}.`,
  };
}

export function quickPaper(s: Setup): PaperRecord {
  const bp = createBlankBlueprint({
    schoolName: s.school,
    board: s.board,
    classLevel: s.grade,
    subject: s.subject,
  });
  bp.title = s.title.trim() || 'Unit Test';
  bp.header.examTitle = bp.title;
  bp.header.durationMinutes = s.duration;
  bp.totalMarks = s.counts.reduce((sum, c, i) => sum + c * marks[i]!, 0);
  bp.sections = patterns
    .map((name, i) => ({
      ...bp.sections[Math.min(i, 1)]!,
      id: generateId('sec'),
      name,
      sourceMode: 'bank_only' as const,
      questionType: (['mcq', 'short', 'long'] as const)[i]!,
      count: s.counts[i]!,
      marksPerQuestion: marks[i]!,
    }))
    .filter((sec) => sec.count);
  const sections: PaperSection[] = bp.sections.map((sec, index) => {
    const k = patterns.indexOf(sec.name);
    sec.name = 'Section ' + String.fromCharCode(65 + index) + ' — ' + sec.name;
    return {
      id: sec.id,
      name: sec.name,
      marksPerQuestion: sec.marksPerQuestion,
      choiceRule: sec.choiceRule,
      questions: Array.from({ length: sec.count }, (_, i) => {
        const item = exercise(s, k, i);
        return {
          ...item,
          id: generateId('q'),
          paperQuestionId: generateId('pq'),
          order: i,
          type: sec.questionType,
          marks: sec.marksPerQuestion,
          difficulty: (['easy', 'medium', 'hard'] as const)[k]!,
          bloom: k === 2 ? 'analyze' : 'apply',
          topic: s.subject,
          origin: 'manual',
          language: 'en',
          hash: item.text,
          createdAt: bp.createdAt,
          updatedAt: bp.createdAt,
        };
      }),
    };
  });
  return {
    id: generateId('paper'),
    title: bp.title,
    blueprintSnapshot: bp,
    sections,
    sets: generateParallelSets(sections),
    status: 'draft',
    language: 'en',
    createdAt: bp.createdAt,
    updatedAt: bp.createdAt,
  };
}
