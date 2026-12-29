import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Studio } from './features/generation/Studio';
const Workspace = lazy(() => import('./Workspace'));
export default function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<p className="p-6">Opening workspace…</p>}>
        <Routes>
          <Route path="/" element={<Studio />} />
          <Route path="/index.html" element={<Studio />} />
          <Route path="/app/*" element={<Workspace />} />
          <Route path="*" element={<a href="/">Return to EduPulse</a>} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
