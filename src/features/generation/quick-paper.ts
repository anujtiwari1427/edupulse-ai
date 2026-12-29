import { createBlankBlueprint } from '../blueprint/blueprint-engine';
import { generateParallelSets } from './parallel-sets';
import { generateId } from '@/src/lib/utils';
import type { PaperRecord, PaperSection, PaperQuestion } from '@/src/lib/zod-schemas';
import { pool, type Source } from './exercises';
export type Row = { count: number; points: number; attempt: number };
export interface Setup {
  grade: number;
  subject: string;
  board: string;
  seed: number;
  rows: Row[];
  sources: Source[];
}
export const boards = [
  'CBSE',
  'ICSE',
  'Maharashtra',
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
  'Jammu and Kashmir',
  'Delhi',
  'Other',
];
export function preset(board: string, grade: number, subject: string, full = false): Row[] {
  const math = subject === 'Mathematics';
  const group = board === 'CBSE' ? 0 : board === 'ICSE' ? 1 : 2;
  let plan =
    grade <= 3
      ? [
          [4, 1],
          [2, 2],
        ]
      : math
        ? [
            [5, 1],
            [5, 2],
            [1, 5],
          ]
        : [
            [4, 1],
            [2, 2],
          ];
  if (group === 1)
    plan =
      math && grade > 3
        ? [
            [5, 1],
            [5, 3, 3],
            [2, 3],
          ]
        : [
            [3, 1],
            [3, 2, 2],
          ];
  if (group === 2)
    plan =
      math && grade > 3
        ? [
            [4, 1],
            [4, 2],
            [3, 4, 2],
          ]
        : [
            [2, 1],
            [4, 2, 3],
          ];
  // Marks-only practice layouts. See CBSE 2025–26 Class X Maths Standard SQP
  // and CISCE 2026 ICSE Mathematics specimen. No claim of official equivalence.
  if (full && math && grade === 10)
    plan =
      group === 0
        ? [
            [20, 1],
            [5, 2],
            [6, 3],
            [4, 5],
            [3, 4],
          ]
        : group === 1
          ? [
              [8, 5],
              [7, 10, 4],
            ]
          : [
              [8, 1],
              [6, 2],
              [4, 3],
              [2, 4],
            ];
  return plan.map(([count, points, attempt]) => ({
    count: count!,
    points: points!,
    attempt: attempt ?? count!,
  }));
}

export function quickPaper(s: Setup) {
  const bp = createBlankBlueprint({
    board:
      s.board === 'CBSE'
        ? 'CBSE'
        : s.board === 'ICSE'
          ? 'ICSE'
          : s.board === 'Maharashtra'
            ? 'MAHARASHTRA'
            : 'OTHER',
    classLevel: s.grade,
    subject: s.subject,
  });
  bp.header.boardLabel = s.board === 'ICSE' && s.grade > 10 ? 'ISC' : s.board;
  bp.language = s.subject === 'Marathi' ? 'mr' : s.subject === 'Hindi' ? 'hi' : 'en';
  bp.header.generalInstructions = [
    'Answer all questions unless a section gives a choice.',
    'Show your working where applicable.',
  ];
  const sources = s.sources.map((src) => pool(src, s.subject, s.grade, s.seed));
  const seen = new Set<string>();
  let turn = 0,
    missing = 0;
  const sections: PaperSection[] = [];
  const defaults = bp.sections;
  bp.sections = [];
  bp.totalMarks = 0;
  for (const row of s.rows) {
    const questions: PaperQuestion[] = [];
    let exhausted = 0;
    while (questions.length < row.count && exhausted < sources.length) {
      const pos = turn++ % sources.length;
      const item = sources[pos]!(row.points);
      if (!item) {
        exhausted++;
        continue;
      }
      exhausted = 0;
      const identity = item.text.toLowerCase().replace(/\s+/g, ' ').trim();
      if (seen.has(identity)) continue;
      seen.add(identity);
      // Vary placement across chapters that each start with their first item.
      if (item.options && !s.sources[pos]!.items) {
        const rotation = (turn + Math.floor(turn / 3) + s.seed) % 4;
        item.options = [...item.options.slice(rotation), ...item.options.slice(0, rotation)];
      }
      const type = item.options
        ? 'mcq'
        : item.text.includes('____')
          ? 'fill_blank'
          : row.points >= 4
            ? 'long'
            : 'short';
      questions.push({
        ...item,
        id: generateId('q'),
        paperQuestionId: generateId('pq'),
        type,
        topic: s.sources[pos]!.name,
        language: bp.language,
        order: questions.length,
        marks: row.points,
        answer: item.answer,
        origin: item.bookId ? 'bank' : 'manual',
        hash: item.text,
        createdAt: bp.createdAt,
        updatedAt: bp.updatedAt,
        difficulty: row.points > 3 ? 'hard' : row.points > 1 ? 'medium' : 'easy',
        bloom: s.subject === 'Mathematics' ? 'apply' : 'remember',
      });
    }
    missing += row.count - questions.length;
    if (!questions.length) continue;
    const id = generateId('sec');
    const attempt = Math.min(row.attempt, questions.length);
    const choice = attempt < questions.length;
    const choiceRule = {
      enabled: choice,
      attemptCount: attempt,
      totalCount: questions.length,
      internalChoiceCount: 0,
    };
    const instructions = choice
      ? 'Attempt any ' + attempt + ' of ' + questions.length + '.'
      : 'Attempt all questions.';
    const name =
      'Section ' + String.fromCharCode(65 + sections.length) + (choice ? ' · Any ' + attempt : '');
    sections.push({ id, name, choiceRule, instructions, questions, marksPerQuestion: row.points });
    bp.totalMarks += attempt * row.points;
    bp.sections.push({
      ...defaults[1]!,
      id,
      name,
      instructions,
      count: questions.length,
      marksPerQuestion: row.points,
      questionType: questions[0]!.type,
      choiceRule,
      sourceMode: 'bank_only',
      chapterIds: s.sources.flatMap((src) => (src.id ? [src.id] : [])),
    });
  }
  const paper: PaperRecord = {
    id: generateId('paper'),
    title: bp.title,
    blueprintSnapshot: bp,
    sections,
    sets: generateParallelSets(sections),
    status: 'draft',
    language: bp.language,
    createdAt: bp.createdAt,
    updatedAt: bp.updatedAt,
  };
  return { paper, missing };
}
