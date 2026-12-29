import { useState, useMemo, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  FileText,
  Settings,
  SlidersHorizontal,
  Layers,
  Minus,
  Plus,
  RefreshCw,
  Maximize2,
  X,
  ArrowRight,
  LayoutGrid,
  PenLine,
  Clock3,
  Files,
  KeyRound,
  ChevronDown,
  Menu,
  LayoutTemplate,
} from 'lucide-react';
import { quickPaper, patterns, marks, subjects, type Setup } from './quick-paper';
import { repository } from '../storage/repository';
import { sha256Hex, normalizeQuestionText } from '@/src/lib/utils';
import './studio.css';

const initial: Setup = {
  subject: 'Mathematics',
  board: 'CBSE',
  grade: 10,
  title: 'Unit Test 1',
  school: '',
  duration: 60,
  counts: [5, 5, 1],
  seed: 0,
};

export function Studio() {
  const [s, set] = useState(initial);
  const paper = useMemo(() => quickPaper(s), [s]);
  const [key, showKey] = useState(false);
  const [menu, openMenu] = useState(false);
  const [busy, save] = useState(false);
  const [error, warn] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);
  const navigate = useNavigate();
  const total = s.counts.reduce((a, b) => a + b, 0);
  const patch = (change: Partial<Setup>) => set({ ...s, ...change });
  async function generate() {
    save(true);
    warn('');
    try {
      const draft = structuredClone(paper);
      await Promise.all(
        draft.sections.flatMap((sec) =>
          sec.questions.map(async (q) => {
            q.hash = await sha256Hex(normalizeQuestionText(q.text));
          })
        )
      );
      await repository.papersRepo.savePaper(draft, 'Created in generator');
      navigate('/app/editor/' + draft.id);
    } catch {
      warn('Could not save the draft. Check available browser storage and try again.');
      save(false);
    }
  }
  function sheet() {
    return (
      <article className="exam">
        {s.school.trim() && <strong>{s.school}</strong>}
        <h2>{paper.title}</h2>
        <p>
          {s.subject} &nbsp;•&nbsp; Class {s.grade} &nbsp;•&nbsp;{' '}
          {s.board === 'MAHARASHTRA' ? 'Maharashtra' : s.board}
        </p>
        <div className="rule">
          <b>Time: {s.duration} min</b>
          <b>Maximum Marks: {paper.blueprintSnapshot.totalMarks}</b>
        </div>
        {key ? (
          <h3>Answer key · Set A</h3>
        ) : (
          <>
            <b>General Instructions</b>
            <ol>
              {paper.blueprintSnapshot.header.generalInstructions.map((x) => (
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
                {sec.questions.length} × {sec.marksPerQuestion} ={' '}
                {sec.questions.length * sec.marksPerQuestion}
              </span>
            </h3>
            {sec.questions.map((q, i) => (
              <div className="problem" key={q.id}>
                <b>{i + 1}.</b>
                <div>
                  {key ? q.answer : q.text}
                  {!key && q.options && (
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
        {!total && <p>Add a question to start your paper.</p>}
      </article>
    );
  }
  return (
    <div className="studio">
      <header>
        <div className="wrap">
          <Link className="studioLogo" to="/">
            <img src="/icon.svg" alt="" width="36" />
            EduPulse <em>AI</em>
          </Link>
          <nav className={menu ? 'open' : ''}>
            <Link to="/" aria-current="page" onClick={() => openMenu(false)}>
              <PenLine />
              Generator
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
            <h1>Question paper generator</h1>
            <p>Build a practice paper, review the answers and export to PDF or Word.</p>
          </div>
          <Link to="/app" className="secondary" aria-label="Open Workspace">
            <LayoutGrid />
            Open workspace
          </Link>
        </div>
        <div className="workbench">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void generate();
            }}
          >
            <fieldset disabled={busy}>
              <section className="box">
                <h2>
                  <SlidersHorizontal />
                  Paper details
                </h2>
                <div className="fields">
                  <label className="wide">
                    Exam title
                    <input
                      value={s.title}
                      required
                      maxLength={150}
                      onChange={(e) => patch({ title: e.target.value })}
                    />
                  </label>
                  <label>
                    Board
                    <div>
                      <select
                        value={s.board}
                        onChange={(e) => patch({ board: e.target.value as Setup['board'] })}
                      >
                        <option>CBSE</option>
                        <option>ICSE</option>
                        <option value="MAHARASHTRA">Maharashtra</option>
                      </select>
                      <ChevronDown />
                    </div>
                  </label>
                  <label>
                    Class
                    <div>
                      <select value={s.grade} onChange={(e) => patch({ grade: +e.target.value })}>
                        {[8, 9, 10].map((g) => (
                          <option key={g} value={g}>
                            Class {g}
                          </option>
                        ))}
                      </select>
                      <ChevronDown />
                    </div>
                  </label>
                  <label>
                    Subject
                    <div>
                      <select
                        value={s.subject}
                        onChange={(e) => patch({ subject: e.target.value as Setup['subject'] })}
                      >
                        {subjects.map((sub) => (
                          <option key={sub}>{sub}</option>
                        ))}
                      </select>
                      <ChevronDown />
                    </div>
                  </label>
                  <label>
                    Duration
                    <div>
                      <select
                        value={s.duration}
                        onChange={(e) => patch({ duration: +e.target.value })}
                      >
                        {[15, 30, 45, 60, 90, 120, 150, 180].map((n) => (
                          <option key={n} value={n}>
                            {n} minutes
                          </option>
                        ))}
                      </select>
                      <Clock3 />
                    </div>
                  </label>
                </div>
                <details>
                  <summary>School name (optional)</summary>
                  <input
                    aria-label="School name"
                    placeholder="Enter school name"
                    maxLength={180}
                    value={s.school}
                    onChange={(e) => patch({ school: e.target.value })}
                  />
                </details>
              </section>
              <section className="box pattern">
                <h2>
                  <Layers />
                  Question pattern <small>{paper.blueprintSnapshot.totalMarks} marks</small>
                </h2>
                {patterns.map((name, k) => (
                  <div className="row" key={name}>
                    <b>{String.fromCharCode(65 + k)}</b>
                    <div>
                      {name}
                      <span>
                        {marks[k]} {k ? 'marks' : 'mark'} each
                      </span>
                    </div>
                    <div className="counter">
                      {[-1, 1].map((delta) => (
                        <button
                          type="button"
                          key={delta}
                          aria-label={(delta < 0 ? 'Remove ' : 'Add ') + name}
                          disabled={s.counts[k]! + delta < 0 || s.counts[k]! + delta > 10}
                          onClick={() =>
                            patch({ counts: s.counts.map((n, i) => (i === k ? n + delta : n)) })
                          }
                        >
                          {delta < 0 ? <Minus /> : <Plus />}
                        </button>
                      ))}
                      <output>{s.counts[k]}</output>
                    </div>
                  </div>
                ))}
                <button className="generate" disabled={!total || !s.title.trim()}>
                  {busy ? 'Saving…' : 'Generate paper'}
                  <ArrowRight />
                </button>
                {error && <p role="alert">{error}</p>}
              </section>
            </fieldset>
            <Link className="advanced" to="/app/create">
              Use textbooks, question banks or AI <ArrowRight />
            </Link>
          </form>
          <section className="preview box">
            <div className="bar">
              <h2>
                <FileText />
                Live preview
              </h2>
              <button
                className="tool"
                title="New question variation"
                aria-label="New question variation"
                onClick={() => patch({ seed: s.seed + 1 })}
              >
                <RefreshCw />
              </button>
              <button
                className="tool"
                title="Expand preview"
                aria-label="Expand preview"
                onClick={() => dialog.current?.showModal()}
              >
                <Maximize2 />
              </button>
            </div>
            <div className="tabs">
              {[false, true].map((v) => (
                <button key={String(v)} aria-pressed={v === key} onClick={() => showKey(v)}>
                  {v ? (
                    <>
                      <KeyRound />
                      Answer key
                    </>
                  ) : (
                    <>Question paper</>
                  )}
                </button>
              ))}
            </div>
            <div className="canvas" tabIndex={0}>
              {sheet()}
            </div>
            <footer>
              {total} questions <span>·</span> {paper.blueprintSnapshot.totalMarks} marks{' '}
              <span>·</span> {s.duration} min
            </footer>
          </section>
        </div>
        <p className="note">
          Built-in exercises cover algebra, rates and English grammar. Board and class labels do not
          guarantee syllabus coverage. For a board-specific pattern,{' '}
          <Link to="/app/templates">choose a template</Link>.
        </p>
      </main>
      <dialog aria-label="Expanded preview" ref={dialog}>
        <button className="tool" aria-label="Close preview" onClick={() => dialog.current?.close()}>
          <X />
        </button>
        {sheet()}
      </dialog>
    </div>
  );
}
