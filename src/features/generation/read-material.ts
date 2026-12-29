import type { Worker } from 'tesseract.js';

export async function readMaterial(
  file: File,
  range: string,
  signal: AbortSignal,
  report: (message: string) => void
) {
  const ext = file.name.split('.').pop()?.toLowerCase();
  if (!file.size || file.size > 100 * 1024 * 1024)
    throw Error('Choose a non-empty file up to 100 MB.');
  if (ext === 'txt' || ext === 'md') return file.slice(0, 240000).text();
  if (ext === 'docx' || ext === 'epub') {
    const { createWorkerClient } = await import('../ingestion/ingestion-service');
    signal.throwIfAborted();
    const client = createWorkerClient();
    const stop = () => client.terminate();
    signal.addEventListener('abort', stop, { once: true });
    try {
      const buffer = await file.arrayBuffer();
      signal.throwIfAborted();
      const pages = await (ext === 'docx'
        ? client.api.parseDocx(buffer)
        : client.api.parseEpub(buffer));
      return pages.map((p) => p.text).join('\n');
    } finally {
      signal.removeEventListener('abort', stop);
      stop();
    }
  }
  let worker: Worker | undefined;
  function stop() {
    void worker?.terminate();
    worker = undefined;
  }
  signal.addEventListener('abort', stop, { once: true });
  async function recognize(canvas: HTMLCanvasElement) {
    signal.throwIfAborted();
    if (!worker) {
      report('Preparing English text recognition…');
      const [{ createWorker }, script, core] = await Promise.all([
        import('tesseract.js'),
        import('tesseract.js/dist/worker.min.js?url'),
        import('tesseract.js-core/tesseract-core-lstm.wasm.js?url'),
      ]);
      signal.throwIfAborted();
      worker = await createWorker('eng', 1, {
        workerPath: script.default,
        corePath: core.default,
        langPath: '/assets/ocr',
        workerBlobURL: false,
        errorHandler: () => {},
      });
      if (signal.aborted) {
        stop();
        signal.throwIfAborted();
      }
    }
    report('Reading printed text…');
    return (await worker!.recognize(canvas)).data.text.trim();
  }
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d')!;
  try {
    if (ext === 'pdf') {
      const pdfjs = await import('pdfjs-dist');
      pdfjs.GlobalWorkerOptions.workerSrc = (
        await import('pdfjs-dist/build/pdf.worker.min.mjs?url')
      ).default;
      const task = pdfjs.getDocument({ data: await file.arrayBuffer(), useSystemFonts: true });
      try {
        const pdf = await task.promise;
        const match = /^(\d+)(?:\s*[-–]\s*(\d+))?$/.exec(
          range.trim() || '1-' + Math.min(10, pdf.numPages)
        );
        const start = Number(match?.[1]),
          end = Number(match?.[2] ?? start);
        if (!start || end < start || end > pdf.numPages || end - start >= 30)
          throw Error('Choose up to 30 consecutive pages between 1 and ' + pdf.numPages + '.');
        const parts: string[] = [];
        for (let n = start; n <= end; n++) {
          signal.throwIfAborted();
          report('Reading page ' + n + ' of ' + end + '…');
          const page = await pdf.getPage(n);
          const content = await page.getTextContent();
          let text = content.items
            .map((x) => ('str' in x ? x.str : ''))
            .join(' ')
            .replace(/\s+/g, ' ')
            .trim();
          if (text.length < 30) {
            const base = page.getViewport({ scale: 1 });
            const viewport = page.getViewport({
              scale: Math.min(3, 2200 / Math.max(base.width, base.height)),
            });
            canvas.width = viewport.width;
            canvas.height = viewport.height;
            await page.render({ canvas, canvasContext: ctx, viewport }).promise;
            text = (await recognize(canvas)) || text;
          }
          parts.push(text);
          page.cleanup();
        }
        return parts.join('\n');
      } finally {
        await task.destroy();
      }
    }
    if (!['jpg', 'jpeg', 'png', 'webp'].includes(ext || ''))
      throw Error('Choose a PDF, Word document, EPUB, text file or JPG, PNG or WebP image.');
    const image = await createImageBitmap(file);
    const scale = Math.min(1, 2400 / Math.max(image.width, image.height));
    canvas.width = image.width * scale;
    canvas.height = image.height * scale;
    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    image.close();
    return await recognize(canvas);
  } finally {
    signal.removeEventListener('abort', stop);
    stop();
    canvas.width = 0;
  }
}
