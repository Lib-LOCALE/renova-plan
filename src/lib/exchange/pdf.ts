import type { PDFDocumentProxy } from 'pdfjs-dist';
import { dataUrlBytes, shrink } from '../state/platform';

/** Un point PDF fait 1/72 de pouce. */
const POINT = 0.0254 / 72;
const SIDE = 2400;

export interface PdfPage {
  src: string;
  aspect: number;
  /** Largeur du papier, en mètres. */
  paper: number;
  /** Échelle écrite sur la feuille : 50 pour 1:50. */
  scale: number | null;
}

/** Décodeurs d'images scannées, livrés avec l'application : rien n'est demandé au réseau. */
class Decoders {
  async fetch({ filename }: { filename: string }): Promise<Uint8Array> {
    if (filename === 'jbig2.wasm') return dataUrlBytes((await import('pdfjs-dist/wasm/jbig2.wasm?url&inline')).default);
    if (filename === 'openjpeg.wasm') return dataUrlBytes((await import('pdfjs-dist/wasm/openjpeg.wasm?url&inline')).default);
    throw new Error(`${filename} absent`);
  }
}

export async function openPdf(data: Uint8Array): Promise<PDFDocumentProxy> {
  const [pdf, worker] = await Promise.all([import('pdfjs-dist'), import('pdfjs-dist/build/pdf.worker.min.mjs')]);
  // Lu dans la page : un fil séparé demanderait un second fichier, absent de la version en un seul fichier.
  (globalThis as { pdfjsWorker?: unknown }).pdfjsWorker = worker;
  try {
    return await pdf.getDocument({ data, useSystemFonts: true, useWorkerFetch: false, BinaryDataFactory: Decoders }).promise;
  } catch (e) {
    if (e instanceof Error && e.name === 'PasswordException') throw new Error('Ce PDF est protégé par un mot de passe.');
    throw new Error('Ce PDF est illisible.');
  }
}

/** Cherche « 1/50 » ou « 1 : 100 » dans les textes ; une feuille qui en cite plusieurs reste à trancher. */
export function findScale(text: string): number | null {
  const found = new Set<number>();
  for (const m of text.matchAll(/(?<![\d.,/])1\s?[:/]\s?(\d{2,4})(?![\d/]|[.,]\d)/g)) {
    const n = +m[1];
    if ([10, 20, 25, 50, 75, 100, 125, 150, 200, 250, 500, 1000].includes(n)) found.add(n);
  }
  return found.size === 1 ? [...found][0] : null;
}

export async function pdfPage(doc: PDFDocumentProxy, number: number): Promise<PdfPage> {
  const page = await doc.getPage(number);
  const flat = page.getViewport({ scale: 1 });
  const viewport = page.getViewport({ scale: SIDE / Math.max(flat.width, flat.height) });
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(viewport.width);
  canvas.height = Math.round(viewport.height);
  await page.render({ canvas, viewport, background: '#ffffff' }).promise;
  const text = await page.getTextContent().then((c) => c.items.map((i) => ('str' in i ? i.str : '')).join(' '), () => '');
  const src = shrink(canvas, canvas.width, canvas.height, canvas.toDataURL('image/png'));
  page.cleanup();
  return { src, aspect: flat.width / flat.height, paper: flat.width * page.userUnit * POINT, scale: findScale(text) };
}
