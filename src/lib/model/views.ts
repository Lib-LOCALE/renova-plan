import type { Photo, Project } from './types';

const isImage = (s: unknown): s is string => typeof s === 'string' && s.startsWith('data:image/');
const point = (v: unknown): v is [number, number, number] => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite);

/** Vues et photos d'un fichier : on écarte ce qui est abîmé, et toute image qui viendrait du réseau. */
export function cleanViews(p: Project): Project {
  if (p.views) p.views = (Array.isArray(p.views) ? p.views : []).filter((v) => v?.id && point(v.eye) && point(v.target) && isImage(v.thumb));
  if (p.photos) {
    p.photos = (Array.isArray(p.photos) ? p.photos : []).filter((x) => x?.id && isImage(x.thumb)).map((x) => ({
      ...x,
      name: String(x.name ?? ''),
      date: Number.isNaN(Date.parse(`${x.date}T12:00`)) ? '2026-01-01' : x.date,
      src: isImage(x.src) ? x.src : undefined,
    }));
  }
  return p;
}

/** Sépare les photos en pleine taille du projet : elles ne passent ni dans l'historique ni dans la sauvegarde automatique. */
export function takePictures(p: Project): Record<string, string> {
  const out: Record<string, string> = {};
  p.photos = p.photos?.map(({ src, ...x }) => {
    if (src) out[x.id] = src;
    return x;
  });
  return out;
}

/** Projet complet, prêt pour un fichier. */
export const withPictures = (p: Project, pictures: Record<string, string>): Project => (p.photos?.length ? { ...p, photos: p.photos.map((x) => ({ ...x, src: pictures[x.id] })) } : p);

/** Premier nom libre : « Vue 1 », « Vue 2 »… */
export function nextName(word: string, list: { name: string }[]): string {
  let n = list.length + 1;
  while (list.some((v) => v.name === `${word} ${n}`)) n++;
  return `${word} ${n}`;
}

/** Photos dans l'ordre du chantier. */
export const byDate = (list: Photo[] = []) => [...list].sort((a, b) => a.date.localeCompare(b.date));
