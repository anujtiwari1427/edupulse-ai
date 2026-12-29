import { material } from './syllabus';
export type Item = {
  text: string;
  answer: string;
  options?: string[];
  chapterId?: string;
  bookId?: string;
};
export type Source = { name: string; items?: Item[]; id?: string; bookId?: string };

const commonWords = new Set(
  'the and but for with through their them this that these those from around between into over under above below during after before about across within without which where when what while because although however therefore another other some only always often sometimes usually also using have has had were are was been being can could should would must will may more most than such each very many they there these'.split(
    ' '
  )
);

// Keep teacher-authored Q | A pairs intact. For prose, blank one distinctive
// word, preserving the sentence and its source language.
export function fromNotes(text: string): Item[] {
  const result: Item[] = [];
  const seen = new Set<string>();
  for (const line of text
    .slice(0, 60000)
    .split('\n')
    .flatMap((line) => (line.includes('|') ? [line] : line.split(/(?<=[.!?।])\s+/u)))) {
    const [left, right] = line.split('|').map((x) => x.trim());
    if (!left || left.length > 600) continue;
    if (right) {
      result.push({ text: left, answer: right });
      continue;
    }
    const words = left.match(/[\p{L}\p{M}\p{N}]+/gu) || [];
    if (words.length < 4) continue;
    const answer = [...words]
      .sort((a, b) => b.length - a.length)
      .find(
        (w) =>
          w.length >= 3 &&
          !commonWords.has(w.toLowerCase()) &&
          !seen.has(w) &&
          left.indexOf(w) === left.lastIndexOf(w)
      );
    if (answer) {
      seen.add(answer);
      result.push({ text: left.replace(answer, '________'), answer });
    }
    if (result.length >= 160) break;
  }
  return result.slice(0, 160);
}

function option(item: Item, answers: string[], i: number) {
  const others = [...new Set(answers)].filter((x) => x !== item.answer);
  if (others.length < 3) return item;
  const opts = [...others.slice(i % others.length), ...others.slice(0, i % others.length)].slice(
    0,
    3
  );
  opts.splice((i * 7 + 1) % 4, 0, item.answer);
  return { ...item, options: opts };
}

function maths(topic: string, grade: number, i: number, points: number): Item {
  const a = 2 + (i % 8),
    b = 2 + (Math.floor(i / 8) % 8),
    n = i + 2,
    d = 3 + (i % 5);
  let text = '',
    answer = 0,
    work = '';
  switch (topic) {
    case 'Addition':
      text = `What is ${a} + ${b}?`;
      answer = a + b;
      break;
    case 'Subtraction':
      text = `Subtract ${a} from ${a + b}.`;
      answer = b;
      break;
    case 'Place value':
      text = `Write the number with ${b} tens and ${a} ones.`;
      answer = b * 10 + a;
      break;
    case 'Multiplication':
      text = `There are ${a} trays of ${b} cups each. How many cups are there?`;
      answer = a * b;
      work = `${a} × ${b}`;
      break;
    case 'Division':
      text = `Share ${a * b} pencils equally among ${b} pupils. How many pencils does each get?`;
      answer = a;
      work = `${a * b} ÷ ${b}`;
      break;
    case 'Perimeter':
      text = `A rectangular plot is ${n} m long and ${d} m wide. Find its perimeter in metres.`;
      answer = 2 * (n + d);
      work = `2 × (${n} + ${d})`;
      break;
    case 'Fractions':
      text = `Find ${a}/${a + 1} of ${(a + 1) * b}.`;
      answer = a * b;
      work = `${a} × ${b}`;
      break;
    case 'Percentages':
      text = `What is a ${5 * d}% discount on a price of Rs ${n * 20}, in rupees?`;
      answer = n * d;
      work = `${5 * d} × ${n * 20} / 100`;
      break;
    case 'Averages':
      text = `Find the mean of ${n - 1}, ${n} and ${n + 1}.`;
      answer = n;
      work = `${n * 3} / 3`;
      break;
    case 'Linear equations':
      text = `Solve ${d}x + ${a} = ${d * n + a} for x.`;
      answer = n;
      work = `(${d * n + a} − ${a}) / ${d}`;
      break;
    case 'Quadratic equations':
      if (i % 3 === 1) {
        text = `Find the sum of the roots of x² − ${n + d}x + ${n * d} = 0.`;
        answer = n + d;
        work = `−(−${n + d}) / 1`;
      } else if (i % 3 === 2) {
        text = `Calculate the discriminant of x² + ${n + d}x + ${n * d} = 0.`;
        answer = (n - d) ** 2;
        work = `${n + d}² − 4 × ${n * d}`;
      } else {
        text = `If ${n} is a root of x² − ${n + d}x + k = 0, find k.`;
        answer = n * d;
        work = `k = ${n + d} × ${n} − ${n}²`;
      }
      break;
    case 'Coordinate geometry':
      text = `Find the x-coordinate of the midpoint of (${n}, ${a}) and (${n + 2 * d}, ${b}).`;
      answer = n + d;
      work = `(${n} + ${n + 2 * d}) / 2`;
      break;
    case 'Straight lines':
      text = `Find the slope through (1, ${n}) and (3, ${n + 2 * d}).`;
      answer = d;
      work = `(${n + 2 * d} − ${n}) / (3 − 1)`;
      break;
    case 'Differentiation':
      text = `For f(x) = ${n}x² + ${a}x, find f′(${d}).`;
      answer = 2 * n * d + a;
      work = `f′(x) = ${n * 2}x + ${a}, so f′(${d})`;
      break;
    case 'Integration':
      text = `Evaluate the definite integral of ${n * 2}x from 0 to ${d}.`;
      answer = n * d * d;
      work = `[${n}x²] from 0 to ${d}`;
      break;
    case 'Matrices':
      text = `Find the determinant of the matrix with rows (${n}, 1) and (${a}, ${d}).`;
      answer = n * d - a;
      work = `${n} × ${d} − ${a}`;
      break;
    case 'Probability':
      text = `A bag contains ${n} blue balls and ${d} red balls. A ball is drawn and replaced ${(n + d) * 2} times. Find the expected number of blue draws.`;
      answer = 2 * n;
      work = `${(n + d) * 2} × ${n}/${n + d}`;
      break;
    default: {
      const count = 5 + (i % 7);
      if (points >= 4) {
        const last = n + (count - 1) * d;
        return {
          text: `An auditorium has ${n} seats in its first row. Each next row has ${d} more seats. For ${count} rows, state the common difference, find the number of seats in the last row and calculate the total capacity.`,
          answer: `Difference = ${d}. Last row = ${n} + ${count - 1} × ${d} = ${last}. Total = ${count} × (${n} + ${last}) / 2 = ${(count * (n + last)) / 2}.`,
        };
      }
      text = `An arithmetic progression starts at ${n} with common difference ${d}. Find term number ${count}.`;
      answer = n + (count - 1) * d;
      work = `${n} + ${count - 1} × ${d}`;
    }
  }
  if (points === 1)
    return option(
      { text, answer: String(answer) },
      [answer + 1, answer - 1, answer + 2, answer + 3].map(String),
      i
    );
  if (points >= 4 && topic === 'Quadratic equations' && i % 3 === 0)
    return {
      text:
        text +
        ' Find the other root, factorise the polynomial and verify the product of the roots.',
      answer: `${work} = ${answer}. Other root = ${d}. Factors: (x − ${n})(x − ${d}). Product = ${n} × ${d} = ${answer}.`,
    };
  if (points >= 4 && topic === 'Coordinate geometry')
    return {
      text: text + ' Also find the y-coordinate and the squared distance between the two points.',
      answer: `${work} = ${answer}. Midpoint y = (${a} + ${b}) / 2 = ${(a + b) / 2}. Distance squared = ${2 * d}² + (${a} − ${b})² = ${4 * d * d + (a - b) ** 2}.`,
    };
  if (points >= 4 && topic === 'Quadratic equations') {
    return {
      text: text + ' Solve the equation and verify the sum and product of the roots.',
      answer: `${work} = ${answer}. Roots: ${i % 3 === 1 ? n : -n} and ${i % 3 === 1 ? d : -d}. Sum = ${i % 3 === 1 ? n + d : -n - d}, product = ${n * d}.`,
    };
  }
  if (points >= 4 && grade >= 6)
    return {
      text:
        text +
        ' Show the steps. How would the result change if the final value increased by 25%? Calculate the new value.',
      answer: `${work} = ${answer}. Multiply by 1.25 to obtain ${answer * 1.25}.`,
    };
  return {
    text: text + ' Show your working.',
    answer: work ? work + ' = ' + answer : String(answer),
  };
}

export function pool(src: Source, subject: string, grade: number, seed: number) {
  const facts = material[subject]?.[src.name]?.split(';').map((pair) => pair.split('|')) || [];
  const size = src.items?.length ?? (subject === 'Mathematics' ? 64 : facts.length);
  const answers = src.items?.map((x) => x.answer) ?? facts.map((x) => x[0]!);
  let cursor = 0;
  return (points: number): Item | undefined => {
    if (cursor >= size) return;
    const i = (cursor++ + seed * (size === 7 ? 3 : 7)) % size;
    if (src.items) {
      const item = src.items[i]!;
      return { ...item, chapterId: src.id, bookId: src.bookId };
    }
    if (subject === 'Mathematics') return maths(src.name, grade, i, points);
    const [term, meaning] = facts[i]!;
    const prompt =
      subject === 'Hindi'
        ? 'सही शब्द लिखिए'
        : subject === 'Marathi'
          ? 'योग्य शब्द लिहा'
          : 'Identify the term';
    const q = { text: prompt + ' — ' + meaning + '.', answer: term! };
    if (points === 1) return option(q, answers, i + seed);
    if (
      subject !== 'Hindi' &&
      subject !== 'Marathi' &&
      src.name !== 'Irregular verbs' &&
      subject !== 'Sanskrit'
    ) {
      const other = facts[(i + 1) % size]!;
      if (points >= 3)
        return {
          text: `What do the following refer to in ${src.name.toLowerCase()}? (a) ${meaning} (b) ${other[1]}. Explain each in your own words.`,
          answer: `(a) ${term}: ${meaning}. (b) ${other[0]}: ${other[1]}.`,
        };
      return {
        text: `In the context of ${src.name.toLowerCase()}, what does “${term}” refer to?`,
        answer: meaning!,
      };
    }
    if (points >= 3 && subject === 'English' && src.name === 'Irregular verbs')
      return {
        text: `Give the ${meaning} and use it in a sentence.`,
        answer: term! + '. Accept a grammatically correct sentence using this verb.',
      };
    return q;
  };
}
