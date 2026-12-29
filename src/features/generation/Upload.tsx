import { useEffect, useRef, useState, useMemo } from 'react';
import { FileUp, Camera, X, ArrowRight, FileText, ShieldCheck } from 'lucide-react';
import { materialQuestions } from './material-questions';
import type { Source } from './exercises';

export function Upload({ apply }: { apply: (src: Source) => void }) {
  const picker = useRef<HTMLInputElement>(null),
    camera = useRef<HTMLInputElement>(null);
  const current = useRef<AbortController | null>(null);
  const [file, choose] = useState<File>();
  const [range, pages] = useState('');
  const [text, edit] = useState('');
  const [ready, setReady] = useState(false);
  const [error, warn] = useState('');
  const [progress, status] = useState('');
  const [format, select] = useState('Mixed');
  const [drag, highlight] = useState(false);
  const items = useMemo(() => materialQuestions(text, format), [text, format]);
  useEffect(() => () => current.current?.abort(), []);
  function reset() {
    current.current?.abort();
    choose(undefined);
    edit('');
    setReady(false);
    pages('');
    warn('');
    status('');
  }
  async function read(input: File, span: string) {
    current.current?.abort();
    const controller = new AbortController();
    current.current = controller;
    const { signal } = controller;
    const timer = setTimeout(() => {
      controller.abort();
      status('');
      warn('Reading timed out. Try a smaller file or fewer pages.');
    }, 120000);
    status('Reading file…');
    warn('');
    try {
      const { readMaterial } = await import('./read-material');
      const result = (
        await readMaterial(input, span, signal, (msg) => {
          if (!signal.aborted) status(msg);
        })
      ).trim();
      if (signal.aborted) return;
      if (!result) throw Error('No readable text found. Try a clearer photo or a different page.');
      setReady(true);
      edit(result.slice(0, 60000));
      if (result.length > 60000)
        warn('Showing the first 60,000 characters. Use Library for longer books.');
    } catch (e) {
      if (!signal.aborted)
        warn(
          e instanceof Error && /^(Choose |No readable)/.test(e.message)
            ? e.message
            : 'Could not read this file. Try an unlocked document, a clearer image or paste Notes.'
        );
    } finally {
      clearTimeout(timer);
      if (!signal.aborted) status('');
    }
  }
  function start(input?: File) {
    if (!input) return;
    reset();
    choose(input);
    if (!/\.pdf$/i.test(input.name)) void read(input, '');
  }
  return (
    <div className="upload">
      <input
        hidden
        type="file"
        ref={picker}
        accept=".pdf,.docx,.epub,.txt,.md,.jpg,.jpeg,.png,.webp"
        onChange={(e) => {
          start(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
      <input
        hidden
        type="file"
        ref={camera}
        accept="image/*"
        capture="environment"
        onChange={(e) => {
          start(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
      {!file ? (
        <>
          <button
            type="button"
            className={'drop ' + (drag ? 'drag' : '')}
            onClick={() => picker.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              highlight(true);
            }}
            onDragLeave={() => highlight(false)}
            onDrop={(e) => {
              e.preventDefault();
              highlight(false);
              start(e.dataTransfer.files[0]);
            }}
          >
            <FileUp />
            <strong>
              Choose file<span> or drag it here</span>
            </strong>
            <small>PDF, DOCX, EPUB, TXT, MD, JPG, PNG or WebP</small>
          </button>
          <div className="capture">
            <button type="button" onClick={() => camera.current?.click()}>
              <Camera />
              Take a photo
            </button>
            <span>
              <ShieldCheck />
              Processed on this device
            </span>
          </div>
        </>
      ) : (
        <>
          <div className="file">
            <FileText />
            <b>{file.name}</b>
            <button type="button" aria-label="Remove file" onClick={reset}>
              <X />
            </button>
          </div>
          {/\.pdf$/i.test(file.name) && !progress && (
            <div className="range">
              <label>
                PDF pages (e.g. 3–8)
                <input
                  value={range}
                  placeholder="First 10 or fewer"
                  onChange={(e) => {
                    pages(e.target.value);
                    edit('');
                    setReady(false);
                  }}
                />
              </label>
              <button type="button" className="secondary" onClick={() => void read(file, range)}>
                Read pages
              </button>
            </div>
          )}
          {progress && <p role="status">{progress}</p>}
          {error && <p role="alert">{error}</p>}
          {ready && !progress && (
            <div className="notes">
              <label>
                Review extracted text
                <textarea value={text} maxLength={60000} onChange={(e) => edit(e.target.value)} />
              </label>
              <label>
                Question style
                <select value={format} onChange={(e) => select(e.target.value)}>
                  {['Mixed', 'Blanks', 'Multiple choice'].map((f) => (
                    <option key={f}>{f}</option>
                  ))}
                </select>
              </label>
              <p>
                {items.length
                  ? 'Check questions and answers before printing.'
                  : format === 'Multiple choice'
                    ? 'Include at least four distinct answers.'
                    : 'Use full sentences or one question | answer pair per line.'}
              </p>
              <button
                className="generate"
                type="button"
                disabled={!items.length}
                onClick={() => {
                  apply({ name: file.name.slice(0, 100) + (range ? ' · ' + range : ''), items });
                  reset();
                }}
              >
                Add {items.length} question{items.length === 1 ? '' : 's'}
                <ArrowRight />
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
