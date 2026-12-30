/**
 * Photos de chantier en pleine taille : trop lourdes pour la sauvegarde automatique, elles vivent
 * dans la base du navigateur et ne rejoignent le projet que dans le fichier enregistré.
 */
const BASE = 'renovaplan';
const TABLE = 'photos';
let opening: Promise<IDBDatabase> | null = null;

function base(): Promise<IDBDatabase> {
  return (opening ??= new Promise((resolve, reject) => {
    const r = indexedDB.open(BASE, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(TABLE);
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => {
      opening = null;
      reject(r.error);
    };
  }));
}

/** Rend l'enregistrement de la table, une fois tout écrit sur le disque. */
async function write(fn: (s: IDBObjectStore) => void): Promise<void> {
  const db = await base();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(TABLE, 'readwrite');
    fn(tx.objectStore(TABLE));
    tx.oncomplete = () => resolve();
    tx.onerror = tx.onabort = () => reject(tx.error);
  });
}

export const putPictures = (list: Record<string, string>) => write((s) => Object.entries(list).forEach(([id, src]) => s.put(src, id)));

/** Range les photos du projet ouvert, oublie celles des autres et rend tout ce qu'il lui faut. */
export async function syncPictures(ids: string[], known: Record<string, string>): Promise<Record<string, string>> {
  const out = { ...known };
  await write((s) => {
    for (const [id, src] of Object.entries(known)) s.put(src, id);
    const keys = s.getAllKeys();
    keys.onsuccess = () => {
      for (const key of keys.result) {
        const id = String(key);
        if (!ids.includes(id)) s.delete(key);
        else if (!out[id]) {
          const got = s.get(key);
          got.onsuccess = () => (out[id] = got.result);
        }
      }
    };
  });
  return out;
}

/** Une seule image : l'avant à gauche du trait, l'après à droite. */
export function beforeAfter(before: HTMLCanvasElement, after: HTMLCanvasElement, split: number, words: [string, string]): HTMLCanvasElement {
  const g = after.getContext('2d')!;
  const { width: w, height: h } = after;
  const x = Math.round(w * split);
  const u = w / 1280;
  g.drawImage(before, 0, 0, x, h, 0, 0, x, h);
  g.fillStyle = '#fffdf9';
  g.fillRect(x - 1.5 * u, 0, 3 * u, h);
  g.font = `650 ${15 * u}px "Hanken Grotesk Variable", sans-serif`;
  g.textBaseline = 'middle';
  words.forEach((word, i) => {
    const wide = g.measureText(word).width + 24 * u;
    const left = i ? x + 16 * u : x - 16 * u - wide;
    g.fillStyle = '#fffdf9';
    g.beginPath();
    g.roundRect(left, 20 * u, wide, 30 * u, 8 * u);
    g.fill();
    g.fillStyle = '#2b2620';
    g.fillText(word, left + 12 * u, 35.5 * u);
  });
  return after;
}
