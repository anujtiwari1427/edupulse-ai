import { fromNotes, type Item } from './exercises';

// Keep authored pairs on their own lines, including punctuation inside answers.
function sentences(raw: string) {
  const lines = raw
    .replace(/\r/g, '')
    .replace(/(\p{L})-\n(\p{Ll})/gu, '$1$2')
    .split('\n');
  const parts: string[] = [];
  let paragraph = '';
  function flush() {
    if (paragraph) parts.push(...paragraph.split(/(?<=[.!?।])\s+|(?<=[a-z]{3}\.)(?=[A-Z][a-z])/u));
    paragraph = '';
  }
  for (const line of lines) {
    const s = line.trim();
    if (!s || s.includes('|')) {
      flush();
      if (s) parts.push(s);
    } else paragraph = paragraph ? paragraph + ' ' + s : s;
  }
  flush();
  return parts;
}

export function materialQuestions(raw: string, format: string) {
  const unique = new Map<string, Item>();
  for (const sentence of sentences(raw)) {
    const s = sentence.trim();
    if (s.length > 600 || !s || (!s.includes('|') && s.endsWith('?'))) continue;
    const definition = /^([A-Z][\w '-]{1,45}?) (is|are) (.{12,})[.]$/i.exec(s);
    const item =
      definition &&
      !s.includes('|') &&
      format === 'Mixed' &&
      !/^(it|they|this|that|these|those|there|we|he|she)\b/i.test(s)
        ? { text: 'What ' + definition[2] + ' ' + definition[1] + '?', answer: definition[3] + '.' }
        : fromNotes(s)[0];
    if (item && !unique.has(item.text.toLowerCase())) unique.set(item.text.toLowerCase(), item);
    if (unique.size >= 160) break;
  }
  const items = [...unique.values()];
  if (format !== 'Multiple choice') return items;
  const answers = [...new Map(items.map((q) => [q.answer.toLowerCase(), q.answer])).values()];
  if (answers.length < 4) return [];
  return items.map((q, i) => {
    const rest = answers.filter((x) => x.toLowerCase() !== q.answer.toLowerCase());
    const options = Array.from({ length: 3 }, (_, j) => rest[(i + j) % rest.length]!);
    options.splice((i * 3 + 1) % 4, 0, q.answer);
    return { ...q, options };
  });
}
