import { useRef, useMemo, useState, useSyncExternalStore, memo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  FileText,
  Settings,
  RefreshCw,
  Maximize2,
  Menu,
  X,
  ArrowRight,
  LayoutGrid,
  Files,
  LayoutTemplate,
  Plus,
  Check,
  Trash2,
  ArrowLeft,
} from 'lucide-react';
import { quickPaper, preset, boards, type Row } from './quick-paper';
import { subjects, topics } from './syllabus';
import { LibrarySource, Notes } from './ChapterInput';
import type { Source } from './exercises';
import type { PaperRecord } from '@/src/lib/zod-schemas';
import { sha256Hex, normalizeQuestionText } from '@/src/lib/utils';
import { Upload } from './Upload';
import './studio.css';

const Sheet = memo(function Sheet({ paper, answers }: { paper: PaperRecord; answers: boolean }) {
  const { header: h, totalMarks } = paper.blueprintSnapshot;
  return (
    <article className="exam">
      {h.schoolName && <strong>{h.schoolName}</strong>}
      <h2>{paper.title}</h2>
      <p>
        {h.subject} &nbsp;·&nbsp; Class {h.classLevel} &nbsp;·&nbsp; {h.boardLabel}
      </p>
      <div className="rule">
        <b>Time: {h.durationMinutes} min</b>
        <b>Maximum marks: {totalMarks}</b>
      </div>
      {answers ? (
        <h3>Answer key · Set A</h3>
      ) : (
        <>
          <b>Instructions</b>
          <ol>
            {h.generalInstructions.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ol>
        </>
      )}
      {paper.sections.map((sec) => (
        <section key={sec.id}>
          <h3>
            {sec.name}
            <span>
              {sec.choiceRule.attemptCount} × {sec.marksPerQuestion}{' '}
              {sec.marksPerQuestion === 1 ? 'mark' : 'marks'}
            </span>
          </h3>
          {sec.questions.map((q, i) => (
            <div className="problem" key={q.id}>
              <b>{i + 1}.</b>
              <div>
                {answers ? q.answer : q.text}
                {!answers && q.options && (
                  <div className="choices">
                    {q.options.map((opt, j) => (
                      <span key={j}>
                        ({String.fromCharCode(97 + j)}) {opt}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </section>
      ))}
    </article>
  );
});

function NumberField({
  label,
  value,
  max,
  onChange,
}: {
  label: string;
  value: number;
  max: number;
  onChange: (n: number) => void;
}) {
  const [typing, set] = useState<string | null>(null);
  return (
    <input
      type="number"
      inputMode="numeric"
      min={1}
      max={max}
      required
      aria-label={label}
      value={typing ?? value}
      onChange={(e) => {
        const raw = e.target.value;
        set(raw);
        if (Number.isInteger(+raw) && +raw >= 1 && +raw <= max) onChange(+raw);
      }}
      onBlur={() => set(null)}
    />
  );
}

const modes = ['Upload', 'Library', 'Notes', 'Topics'] as const;

function subscribeLayout(update: () => void) {
  const media = window.matchMedia('(max-width: 800px)');
  media.addEventListener('change', update);
  return () => media.removeEventListener('change', update);
}
function compactLayout() {
  return window.matchMedia('(max-width: 800px)').matches;
}
export function Studio() {
  const [expandedOpen, setExpandedOpen] = useState(false);
  const expanded = useRef<HTMLDialogElement>(null);
  const compact = useSyncExternalStore(subscribeLayout, compactLayout);
  const [grade, setGrade] = useState(10);
  const [board, setBoard] = useState('CBSE');
  const [subject, setSubject] = useState('Mathematics');
  const [other, setOther] = useState('');
  const [title, setTitle] = useState('Unit Test 1');
  const [school, setSchool] = useState('');
  const [duration, time] = useState(60);
  const [seed, shuffle] = useState(0);
  const [mode, selectMode] = useState<(typeof modes)[number]>('Upload');
  const [sources, select] = useState<Source[]>([]);
  const [added, store] = useState<Source[]>([]);
  const [rows, plan] = useState(() => preset(board, grade, subject));
  const [answers, showKey] = useState(false);
  const [menu, openMenu] = useState(false);
  const [busy, save] = useState(false);
  const [error, warn] = useState('');
  const [notice, notify] = useState('');
  const [mobile, preview] = useState(false);
  const navigate = useNavigate();
  const actual = subject === 'Other subject' ? other.trim() : subject;
  const catalog = topics(subject, grade);
  const patternKey = JSON.stringify(['edupulse-pattern', board, grade, actual]);
  function savedPattern(write: boolean) {
    try {
      if (write) {
        localStorage.setItem(patternKey, JSON.stringify({ rows, duration }));
        notify('Pattern saved on this device for ' + actual + ', Class ' + grade + '.');
        return;
      }
      const stored = JSON.parse(localStorage.getItem(patternKey) || 'null');
      if (
        !stored ||
        !Array.isArray(stored.rows) ||
        !stored.rows.length ||
        stored.rows.length > 8 ||
        !Number.isInteger(stored.duration) ||
        stored.duration < 10 ||
        stored.duration > 360 ||
        !stored.rows.every(
          (r: Row) =>
            [r.points, r.count, r.attempt].every((v) => Number.isInteger(v) && v > 0) &&
            r.points <= 20 &&
            r.count <= 50 &&
            r.attempt <= r.count
        )
      ) {
        notify('No saved pattern for this board, class and subject.');
        return;
      }
      plan(stored.rows);
      time(stored.duration);
      notify('Saved pattern applied.');
    } catch {
      notify('Pattern storage is unavailable on this device.');
    }
  }
  const isMath = grade === 10 && subject === 'Mathematics';
  const data = useMemo(
    () => quickPaper({ grade, subject, board, sources, rows, seed }),
    [grade, subject, board, sources, rows, seed]
  );
  const sample = useMemo(
    () =>
      quickPaper({
        board,
        grade,
        subject,
        sources: topics(subject, grade)
          .slice(0, 3)
          .map((name) => ({ name })),
        rows: preset(board, grade, subject),
        seed,
      }).paper,
    [board, grade, subject, seed]
  );
  const base = sources.length ? data.paper : sample;
  const bp = base.blueprintSnapshot;
  const name = title.trim() || 'Untitled assessment';
  const paper = {
    ...base,
    title: name,
    blueprintSnapshot: {
      ...bp,
      title: name,
      header: {
        ...bp.header,
        subject: actual,
        schoolName: school,
        examTitle: name,
        durationMinutes: duration,
      },
    },
  };

  const total = rows.reduce((a, b) => a + b.count, 0);
  const marks = rows.reduce((a, b) => a + b.points * b.attempt, 0);
  const usable = total - data.missing;
  const enabled = !!(
    (mode === 'Topics' || sources.every((x) => x.items)) &&
    actual &&
    title.trim() &&
    usable &&
    !data.missing &&
    !busy
  );
  function reset(nextBoard: string, g: number, sub: string) {
    notify('');
    setBoard(nextBoard);
    setGrade(g);
    setSubject(sub);
    if (!sources.some((x) => x.items)) {
      plan(preset(nextBoard, g, sub));
      time(60);
    }
    if (sub !== subject || g !== grade) {
      const pool = topics(sub, g);
      if (mode === 'Topics' && !sources.some((x) => x.items)) {
        select(pool.slice(0, 3).map((name) => ({ name })));
        if (!pool.length) selectMode('Notes');
      } else select((prev) => prev.filter((x) => x.items));
    }
  }
  function add(input: Source[]) {
    const names = input.map((x) => x.name);
    store((prev) => [...prev.filter((x) => !names.includes(x.name)), ...input]);
    select((prev) => [...prev.filter((x) => x.items && !names.includes(x.name)), ...input]);
  }
  function change(index: number, patch: Partial<Row>) {
    plan(rows.map((row, i) => (i !== index ? row : { ...row, ...patch })));
  }
  async function generate() {
    if (!enabled) return;
    save(true);
    warn('');
    try {
      const { repository } = await import('../storage/repository');
      const draft = structuredClone(paper);
      await Promise.all(
        draft.sections.flatMap((sec) =>
          sec.questions.map(async (q) => {
            q.hash = await sha256Hex(normalizeQuestionText(q.text));
          })
        )
      );
      await repository.papersRepo.savePaper(draft, 'Created in paper builder');
      navigate('/app/editor/' + draft.id);
    } catch {
      warn('Could not save this paper. Check device storage and try again.');
      save(false);
    }
  }
  const chips = [
    ...catalog
      .filter((name) => mode === 'Topics' && !added.some((x) => x.name === name))
      .map((name) => ({ name }) as Source),
    ...added,
  ];
  return (
    <div className="studio">
      <header>
        <div className="wrap">
          <Link className="studioLogo" to="/">
            <img src="/icon.svg" alt="" width="36" />
            EduPulse
          </Link>
          <nav className={menu ? 'open' : ''}>
            <Link
              to="/"
              aria-current="page"
              onClick={() => {
                openMenu(false);
                preview(false);
              }}
            >
              <FileText />
              Paper builder
            </Link>
            <Link to="/app/papers">
              <Files />
              My papers
            </Link>
            <Link to="/app/library">
              <BookOpen />
              Library
            </Link>
            <Link to="/app/templates">
              <LayoutTemplate />
              Templates
            </Link>
          </nav>
          <Link className="tool" to="/app/settings" aria-label="Settings">
            <Settings />
          </Link>
          <button
            className="tool hamburger"
            aria-label="Navigation"
            aria-expanded={menu}
            onClick={() => openMenu(!menu)}
          >
            {menu ? <X /> : <Menu />}
          </button>
        </div>
      </header>
      <main className="wrap">
        <div className="intro">
          <div>
            <h1>New question paper</h1>
            <p>Choose your source, set the marks and review the paper.</p>
          </div>
          <Link to="/app" className="secondary" aria-label="Open Workspace">
            <LayoutGrid />
            Workspace
          </Link>
        </div>
        <div className={'workbench ' + (mobile ? 'showPaper' : '')}>
          <form
            id="builder"
            onSubmit={(e) => {
              e.preventDefault();
              void generate();
            }}
          >
            <fieldset disabled={busy}>
              <section className="box sources">
                <h2>
                  Source material {sources.length > 0 && <small>{sources.length} selected</small>}
                </h2>
                <div className="modes">
                  {modes.map((m) => (
                    <button
                      type="button"
                      aria-pressed={mode === m}
                      key={m}
                      onClick={() => {
                        selectMode(m);
                        if (m !== 'Topics') select((prev) => prev.filter((x) => x.items));
                        else if (!sources.length)
                          select(catalog.slice(0, 3).map((name) => ({ name })));
                      }}
                    >
                      {m}
                    </button>
                  ))}
                </div>
                <div hidden={mode !== 'Upload'}>
                  <Upload
                    apply={(src) => {
                      const baseName = src.name;
                      let ordinal = 2;
                      while (added.some((x) => x.name === src.name))
                        src = { ...src, name: baseName + ' (' + ordinal++ + ')' };
                      const combined = [
                        ...sources.filter((x) => x.items && x.name !== src.name),
                        src,
                      ];
                      const count = Math.min(
                        50,
                        new Set(combined.flatMap((x) => x.items!.map((q) => q.text.toLowerCase())))
                          .size
                      );
                      add([src]);
                      if (
                        !sources.length ||
                        data.missing ||
                        (rows.length === 1 && rows[0]?.points === 1)
                      )
                        plan([{ count, attempt: count, points: 1 }]);
                      showKey(false);
                    }}
                  />
                </div>
                {mode === 'Library' && <LibrarySource key={grade + subject} apply={add} />}
                {mode === 'Notes' && <Notes key={grade + subject} apply={add} />}
                {mode === 'Topics' && !catalog.length && (
                  <p>Use Library or Notes to add chapters for this subject.</p>
                )}
                {mode === 'Topics' && catalog.length > 0 && (
                  <p>Practice topics. For textbook-specific material, use Library or Notes.</p>
                )}
                <div className="chips">
                  {chips.map((src) => {
                    const active = sources.some((x) => x.name === src.name);
                    return (
                      <button
                        key={src.name}
                        aria-pressed={active}
                        type="button"
                        onClick={() =>
                          select(
                            active ? sources.filter((x) => x.name !== src.name) : [...sources, src]
                          )
                        }
                      >
                        {active ? <Check /> : <Plus />}
                        {src.name}
                        {src.items ? ' (' + src.items.length + ')' : ''}
                      </button>
                    );
                  })}
                </div>
                {added.length > 0 && <p>Select or deselect sources above. Save before leaving.</p>}
              </section>
              <section className="box">
                <h2>Exam details</h2>
                <div className="fields">
                  <label>
                    Board
                    <select value={board} onChange={(e) => reset(e.target.value, grade, subject)}>
                      {boards.map((b) => (
                        <option value={b} key={b}>
                          {b === 'ICSE' ? 'ICSE / ISC' : b}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Class
                    <select value={grade} onChange={(e) => reset(board, +e.target.value, subject)}>
                      {Array.from({ length: 12 }, (_, i) => (
                        <option key={i} value={i + 1}>
                          Class {i + 1}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Subject
                    <select value={subject} onChange={(e) => reset(board, grade, e.target.value)}>
                      {subjects.map((sub) => (
                        <option key={sub}>{sub}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Duration (min)
                    <NumberField
                      label="Duration"
                      value={duration}
                      max={360}
                      onChange={(n) => time(Math.max(10, n))}
                    />
                  </label>
                  {subject === 'Other subject' && (
                    <label className="wide">
                      Subject name
                      <input
                        required
                        maxLength={120}
                        value={other}
                        onChange={(e) => setOther(e.target.value)}
                      />
                    </label>
                  )}
                  <label className="wide">
                    Exam title
                    <input
                      required
                      value={title}
                      maxLength={180}
                      onChange={(e) => setTitle(e.target.value)}
                    />
                  </label>
                </div>
                <details>
                  <summary>School name</summary>
                  <input
                    aria-label="School name"
                    placeholder="Add your school"
                    maxLength={180}
                    value={school}
                    onChange={(e) => setSchool(e.target.value)}
                  />
                </details>
              </section>
              <section className="box pattern">
                <h2>
                  Paper pattern <small>{marks} marks</small>
                </h2>
                <div className="presets">
                  <button
                    type="button"
                    onClick={() => {
                      plan(preset(board, grade, subject));
                      time(60);
                    }}
                  >
                    Unit test
                  </button>
                  {isMath && (
                    <button
                      type="button"
                      onClick={() => {
                        plan(preset(board, grade, subject, true));
                        time(['CBSE', 'ICSE'].includes(board) ? 180 : 120);
                      }}
                    >
                      {board === 'CBSE'
                        ? 'CBSE 2025–26'
                        : board === 'ICSE'
                          ? 'ICSE 2026'
                          : 'State practice'}{' '}
                      · {['CBSE', 'ICSE'].includes(board) ? 80 : 40} marks
                    </button>
                  )}
                </div>
                <p>
                  {isMath && ['CBSE', 'ICSE'].includes(board)
                    ? 'Practice section totals only. Check question types and internal choices against your specimen.'
                    : 'Editable practice layout. Match the counts and marks to your school or state blueprint.'}
                </p>
                <div className="gridRow">
                  <span />
                  <span>Questions</span>
                  <span>Attempt</span>
                  <span>Marks each</span>
                  <span />
                </div>
                {rows.map((r, i) => {
                  const letter = String.fromCharCode(65 + i);
                  return (
                    <div className="gridRow" key={letter}>
                      <b>{letter}</b>
                      <NumberField
                        label={letter + ' questions'}
                        value={r.count}
                        max={50}
                        onChange={(count) =>
                          change(i, {
                            count,
                            attempt: r.attempt === r.count ? count : Math.min(count, r.attempt),
                          })
                        }
                      />
                      <NumberField
                        label={letter + ' attempt'}
                        value={r.attempt}
                        max={r.count}
                        onChange={(attempt) => change(i, { attempt })}
                      />
                      <NumberField
                        label={letter + ' marks'}
                        value={r.points}
                        max={20}
                        onChange={(points) => change(i, { points })}
                      />
                      <button
                        type="button"
                        className="tool"
                        aria-label={'Remove ' + letter}
                        disabled={rows.length === 1}
                        onClick={() => plan(rows.filter((_, j) => i !== j))}
                      >
                        <Trash2 />
                      </button>
                    </div>
                  );
                })}
                <button
                  type="button"
                  className="add"
                  disabled={rows.length >= 8}
                  onClick={() => plan([...rows, { count: 1, attempt: 1, points: 2 }])}
                >
                  <Plus />
                  Add section
                </button>
                <div className="presets">
                  <button type="button" disabled={!actual} onClick={() => savedPattern(true)}>
                    Save pattern
                  </button>
                  <button type="button" disabled={!actual} onClick={() => savedPattern(false)}>
                    Load pattern
                  </button>
                </div>
                {notice && <p role="status">{notice}</p>}
                {!!sources.length && !!data.missing && (
                  <p role="alert">
                    Available {usable} of {total}. Add more material or reduce question counts.
                  </p>
                )}
                {!!data.missing && !!usable && (
                  <button
                    className="secondary"
                    type="button"
                    onClick={() =>
                      plan(
                        paper.sections.map((sec) => ({
                          count: sec.questions.length,
                          attempt: sec.choiceRule.attemptCount!,
                          points: sec.marksPerQuestion,
                        }))
                      )
                    }
                  >
                    Use available questions
                  </button>
                )}
                <button className="generate desktop" disabled={!enabled}>
                  {busy ? 'Saving…' : 'Generate paper'}
                  <ArrowRight />
                </button>
                {error && <p role="alert">{error}</p>}
              </section>
            </fieldset>
            <Link className="advanced" to="/app/create">
              Advanced blueprint editor <ArrowRight />
            </Link>
          </form>
          <section className="preview box">
            <div className="bar">
              <h2>{sources.length ? 'Live preview' : 'Sample paper'}</h2>
              <button
                className="tool"
                title="New variation"
                aria-label="New variation"
                onClick={() => shuffle(seed + 1)}
              >
                <RefreshCw />
              </button>
              <button
                className="tool"
                aria-label="Expand preview"
                title="Expand preview"
                disabled={!paper.sections.length}
                onClick={() => {
                  setExpandedOpen(true);
                  expanded.current?.showModal();
                }}
              >
                <Maximize2 />
              </button>
              <dialog
                onClose={() => setExpandedOpen(false)}
                ref={expanded}
                aria-label="Expanded preview"
              >
                <div className="proofBar">
                  <b>{answers ? 'Answer key' : 'Question paper'}</b>

                  <button
                    className="tool"
                    aria-label="Close preview"
                    onClick={() => expanded.current?.close()}
                  >
                    <X />
                  </button>
                </div>
                {expandedOpen && <Sheet paper={paper} answers={answers} />}
              </dialog>
            </div>
            <div className="tabs">
              {[false, true].map((v) => (
                <button key={String(v)} aria-pressed={v === answers} onClick={() => showKey(v)}>
                  {v ? 'Answer key' : 'Question paper'}
                </button>
              ))}
            </div>
            <div className="canvas" tabIndex={0}>
              {!!sources.length && !!data.missing && (
                <p role="status">
                  Partial preview · {usable} of {total} questions. Add chapters or edit the pattern.
                </p>
              )}
              {(!compact || mobile) &&
                (!!usable || (!sources.length && !!paper.sections.length)) && (
                  <Sheet paper={paper} answers={answers} />
                )}
            </div>
            <footer>
              {sources.length
                ? usable +
                  ' questions · ' +
                  paper.blueprintSnapshot.totalMarks +
                  ' marks · ' +
                  duration +
                  ' min'
                : 'This sample will be replaced when you add your material.'}
            </footer>
          </section>
        </div>
        <div className="mobileBar">
          <button
            type="button"
            onClick={() => {
              preview(!mobile);
              window.scrollTo({ top: 0, behavior: 'instant' });
            }}
          >
            {mobile ? (
              <>
                <ArrowLeft />
                Edit
              </>
            ) : (
              'Preview'
            )}
          </button>
          <button className="generate" form="builder" disabled={!enabled}>
            {busy
              ? 'Saving…'
              : !sources.length
                ? 'Select a source'
                : data.missing
                  ? usable + ' of ' + total + ' ready'
                  : 'Generate · ' + marks + ' marks'}
          </button>
        </div>
      </main>
    </div>
  );
}
