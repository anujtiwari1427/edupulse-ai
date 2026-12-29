import { useEffect, useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { fromNotes, type Source } from './exercises';
import type { BookRecord, ChapterRecord } from '@/src/lib/zod-schemas';

export function LibrarySource({ apply }: { apply: (data: Source[]) => void }) {
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const [books, setBooks] = useState<BookRecord[]>([]);
  const [book, choose] = useState('');
  const [chapters, list] = useState<ChapterRecord[]>([]);
  const [message, status] = useState('Loading books…');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let current = true;
    void import('../storage/db')
      .then(async ({ db }) => {
        const data = await db.books.toArray();
        if (!current) return;
        setBooks(data);
        status(data.length ? '' : 'Upload a textbook in Library first.');
        if (book) {
          const records = await db.chapters.where('bookId').equals(book).sortBy('order');
          if (current) list(records);
        }
      })
      .catch(() => status('Unable to read local storage.'));
    return () => {
      current = false;
    };
  }, [book]);
  async function load(ch: ChapterRecord | undefined) {
    setBusy(true);
    status('Reading local material…');
    try {
      const { db } = await import('../storage/db');
      const items = await db.questions
        .where(ch ? 'chapterId' : 'bookId')
        .equals(ch?.id ?? book)
        .limit(150)
        .toArray();
      const qs = items.map(({ text, answer, options }) => ({ text, answer, options }));
      if (!qs.length) {
        const chunks = await db.chunks
          .where(ch ? 'chapterId' : 'bookId')
          .equals(ch?.id ?? book)
          .limit(60)
          .toArray();
        qs.push(
          ...fromNotes(
            chunks
              .sort((a, b) => a.pageNumber - b.pageNumber)
              .map((c) => c.text)
              .join('\n')
          ).map((item) => ({ ...item, options: undefined }))
        );
      }
      if (mounted.current && qs.length)
        apply([
          {
            name: ch?.title ?? books.find((b) => b.id === book)!.title,
            id: ch?.id,
            bookId: book,
            items: qs,
          },
        ]);
      status(
        qs.length ? '' : 'No readable text or questions here. Try another chapter or paste notes.'
      );
    } catch {
      status('This chapter could not be read.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="libraryInput">
      <select
        disabled={busy}
        aria-label="Textbook"
        value={book}
        onChange={(e) => {
          list([]);
          choose(e.target.value);
        }}
      >
        <option value="">Select a saved book</option>
        {books.map((b) => (
          <option key={b.id} value={b.id}>
            {b.title} · Class {b.classLevel}
          </option>
        ))}
      </select>
      {book && (
        <select
          aria-label="Book chapter"
          disabled={busy}
          value=""
          onChange={(e) => void load(chapters.find((ch) => ch.id === e.target.value))}
        >
          <option disabled value="">
            Add a chapter
          </option>
          <option value="all">Whole book · first available questions</option>
          {chapters.map((ch) => (
            <option key={ch.id} value={ch.id}>
              {ch.title}
            </option>
          ))}
        </select>
      )}
      <p role="status">{message}</p>
      <Link to="/app/library">Upload or organise books</Link>
    </div>
  );
}

export function Notes({ apply }: { apply: (data: Source[]) => void }) {
  const [name, setName] = useState('');
  const [text, setText] = useState('');
  const [message, status] = useState('');
  return (
    <div className="notes">
      <input
        aria-label="Chapter name"
        placeholder="Chapter name"
        maxLength={120}
        value={name}
        onChange={(e) => setName(e.target.value)}
      />
      <textarea
        aria-label="Chapter notes"
        maxLength={60000}
        placeholder={
          'Paste a passage for fill-in-the-blanks, or enter one pair per line.\nWhat is the capital of India? | New Delhi'
        }
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <button
        type="button"
        className="secondary"
        onClick={() => {
          const items = fromNotes(text);
          if (!items.length || !name.trim()) {
            status('Enter a chapter name and a passage or question–answer pairs.');
            return;
          }
          apply([{ name: name.trim(), items }]);
          setText('');
          setName('');
          status('');
        }}
      >
        Add chapter
      </button>
      <p role="status">{message}</p>
    </div>
  );
}
