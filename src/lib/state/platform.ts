/** Fichiers : dialogues natifs dans Tauri, équivalents navigateur ailleurs. */
export const isTauri = () => typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;

export interface Picked {
  name: string;
  path: string | null;
  text: string;
}

const PROJECT_FILTER = [{ name: 'Projet RenovaPlan', extensions: ['renova', 'json'] }];
const base = (p: string) => p.split(/[\\/]/).pop() ?? p;

/** Fichiers choisis à la main ; plusieurs à la fois pour un objet et ses images. */
export function pickFiles(accept: string, multiple = false): Promise<File[]> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = accept;
    input.multiple = multiple;
    input.onchange = () => resolve([...(input.files ?? [])]);
    input.oncancel = () => resolve([]);
    input.click();
  });
}
export const fileBytes = async (f: File) => new Uint8Array(await f.arrayBuffer());

export async function openProjectFile(): Promise<Picked | null> {
  if (isTauri()) {
    const { open } = await import('@tauri-apps/plugin-dialog');
    const { readTextFile } = await import('@tauri-apps/plugin-fs');
    const path = await open({ multiple: false, filters: PROJECT_FILTER });
    if (typeof path !== 'string') return null;
    return { name: base(path), path, text: await readTextFile(path) };
  }
  const [f] = await pickFiles('.renova,.json');
  return f ? { name: f.name, path: null, text: await f.text() } : null;
}

export async function saveProjectFile(name: string, text: string, path: string | null): Promise<string | null> {
  if (isTauri()) {
    const { save } = await import('@tauri-apps/plugin-dialog');
    const { writeTextFile } = await import('@tauri-apps/plugin-fs');
    const target = path ?? (await save({ defaultPath: `${name}.renova`, filters: PROJECT_FILTER }));
    if (!target) return null;
    await writeTextFile(target, text);
    return target;
  }
  download(`${name}.renova`, new Blob([text], { type: 'application/json' }));
  return `${name}.renova`;
}

export async function exportFile(name: string, data: string | Uint8Array, mime: string): Promise<string | null> {
  if (isTauri()) {
    const { save } = await import('@tauri-apps/plugin-dialog');
    const { writeFile, writeTextFile } = await import('@tauri-apps/plugin-fs');
    const ext = name.split('.').pop()!;
    const target = await save({ defaultPath: name, filters: [{ name: ext.toUpperCase(), extensions: [ext] }] });
    if (!target) return null;
    if (typeof data === 'string') await writeTextFile(target, data);
    else await writeFile(target, data);
    return target;
  }
  download(name, new Blob([data as BlobPart], { type: mime }));
  return name;
}

function download(name: string, blob: Blob) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

async function loadImage(f: File): Promise<{ src: string; image: HTMLImageElement; name: string }> {
  const src = await new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(new Error("Impossible de lire l'image."));
    r.readAsDataURL(f);
  });
  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const i = new Image();
    i.onload = () => resolve(i);
    i.onerror = () => reject(new Error("Ce format d'image n'est pas pris en charge."));
    i.src = src;
  });
  return { src, image, name: f.name.replace(/\.[^.]+$/, '').slice(0, 40) };
}

/** `side` : plus grand côté gardé, pour une image qui sert de motif et non de plan. */
export async function readImage(f: File, side?: number): Promise<{ src: string; aspect: number; name: string }> {
  const { src, image, name } = await loadImage(f);
  const { naturalWidth: w, naturalHeight: h } = image;
  return { src: side ? resize(image, side) : shrink(image, w, h, src), aspect: w / h, name };
}

/** Photo de chantier : pleine taille raisonnable, vignette et jour de la prise de vue. */
export async function readPhoto(f: File) {
  const { image, name } = await loadImage(f);
  const day = new Date(f.lastModified);
  const date = [day.getFullYear(), day.getMonth() + 1, day.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
  return { src: resize(image, 1600), thumb: resize(image, 320), aspect: image.naturalWidth / image.naturalHeight, name, date };
}

function resize(image: HTMLImageElement, side: number): string {
  const canvas = document.createElement('canvas');
  const k = Math.min(1, side / Math.max(image.naturalWidth, image.naturalHeight));
  canvas.width = Math.max(1, Math.round(image.naturalWidth * k));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * k));
  const g = canvas.getContext('2d');
  if (!g) throw new Error("Impossible de lire l'image.");
  g.fillStyle = '#fff';
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.82);
}

const MAX_SIDE = 2400;
const MAX_CHARS = 1_500_000;

/** Réduit une photo trop lourde : une image de 12 Mpx dépasserait la place de la sauvegarde automatique. */
export function shrink(image: CanvasImageSource, w: number, h: number, src: string): string {
  if (src.length <= MAX_CHARS) return src;
  const canvas = document.createElement('canvas');
  const g = canvas.getContext('2d');
  if (!g) return src;
  let out = src;
  for (let side = MAX_SIDE; side >= 1200 && out.length > MAX_CHARS; side -= 400) {
    const k = Math.min(1, side / Math.max(w, h));
    canvas.width = Math.round(w * k);
    canvas.height = Math.round(h * k);
    g.fillStyle = '#fff';
    g.fillRect(0, 0, canvas.width, canvas.height);
    g.drawImage(image, 0, 0, canvas.width, canvas.height);
    const smaller = canvas.toDataURL('image/jpeg', 0.82);
    if (smaller.length < out.length) out = smaller;
  }
  return out;
}

export function dataUrlBytes(url: string): Uint8Array {
  const bin = atob(url.split(',')[1]);
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}
