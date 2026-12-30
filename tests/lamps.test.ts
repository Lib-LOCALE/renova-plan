import { describe, expect, it } from 'vitest';
import { isLit, lampAt, litLamps } from '../src/lib/model/lamps';
import { parseProject } from '../src/lib/model/migrate';
import { addRoom, addWall, removeLevel } from '../src/lib/model/ops';
import { emptyProject, uid, type Item, type Photo, type View } from '../src/lib/model/types';
import { byDate, nextName, takePictures, withPictures } from '../src/lib/model/views';

const lamp = (extra: Partial<Item> = {}): Item => ({ id: uid('i'), level: 'l0', kind: 'elec-plafonnier', x: 1, y: 1, w: 0.3, d: 0.3, h: 0.08, elevation: 2.42, rotation: 0, status: 'existing', ...extra });
const JPG = 'data:image/jpeg;base64,AAAA';
const photo = (extra: Partial<Photo> = {}): Photo => ({ id: uid('ph'), name: 'Séjour', date: '2026-11-03', level: 'l0', aspect: 1.5, thumb: JPG, src: JPG, ...extra });
const view = (extra: Partial<View> = {}): View => ({ id: uid('v'), name: 'Vue 1', mode: 'level', level: 'l0', phase: 'after', cut: 0.5, hour: 15, season: 'summer', eye: [1, 2, 3], target: [0, 0, 0], thumb: JPG, ...extra });

describe('lampes', () => {
  it('suit la phase, le niveau et l’interrupteur de chaque lampe', () => {
    const p = emptyProject();
    p.items = [lamp(), lamp({ status: 'new' }), lamp({ status: 'demolish' }), lamp({ light: { off: true } }), lamp({ level: 'l9' }), lamp({ kind: 'sofa' })];
    expect(litLamps(p, 'before', ['l0'], 8)).toHaveLength(2);
    expect(litLamps(p, 'after', ['l0'], 8)).toHaveLength(2);
    expect(litLamps(p, 'site', ['l0'], 8)).toHaveLength(3);
    expect(isLit(lamp({ kind: 'sofa', light: {} }))).toBe(true);
  });

  it('place le foyer devant une applique, dans le sens où elle est posée', () => {
    const p = emptyProject();
    const at = lampAt(p, lamp({ kind: 'elec-applique', d: 0.1, h: 0.2, elevation: 1.8, rotation: 180 }));
    expect(at.y).toBeCloseTo(1 - 0.11);
    expect(at.z).toBeCloseTo(1.9);
  });

  it('réunit les lampes d’une pièce au-delà de la limite, sans perdre de lumière', () => {
    const p = emptyProject();
    const a = addRoom(p, 'l0', 'Séjour', [{ x: 0, y: 0 }, { x: 4, y: 0 }, { x: 4, y: 4 }, { x: 0, y: 4 }]);
    p.items = [lamp({ x: 1 }), lamp({ x: 3 }), lamp({ x: 10, light: { lumens: 500 } })];
    const two = litLamps(p, 'after', ['l0'], 2);
    expect(two.map((l) => [l.room, l.x, l.lumens])).toEqual([[a.id, 2, 3000], [undefined, 10, 500]]);
    expect(litLamps(p, 'after', ['l0'], 1)).toHaveLength(1);
  });
});

describe('vues et photos', () => {
  it('sort les photos pleine taille du projet, puis les remet dans le fichier', () => {
    const p = emptyProject();
    p.photos = [photo({ id: 'a' }), photo({ id: 'b', src: undefined })];
    const full = takePictures(p);
    expect(full).toEqual({ a: JPG });
    expect(JSON.stringify(p)).not.toContain('"src"');
    const back = parseProject(JSON.stringify(withPictures(p, full)));
    expect(back.photos!.map((x) => x.src)).toEqual([JPG, undefined]);
  });

  it('écarte d’un fichier les vues abîmées et les images venues du réseau', () => {
    const p = emptyProject();
    p.views = [view(), view({ eye: [1, 2] as never }), view({ thumb: 'https://exemple.fr/x.png' })];
    p.photos = [photo({ src: 'https://exemple.fr/x.png' }), photo({ thumb: 'https://exemple.fr/x.png' })];
    const back = parseProject(JSON.stringify(p));
    expect(back.views).toHaveLength(1);
    expect(back.photos).toHaveLength(1);
    expect(back.photos![0].src).toBeUndefined();
  });

  it('nomme, range par date et suit la suppression d’un étage', () => {
    expect(nextName('Vue', [{ name: 'Vue 2' }])).toBe('Vue 3');
    expect(byDate([photo({ id: 'b', date: '2026-12-01' }), photo({ id: 'a' })]).map((x) => x.id)).toEqual(['a', 'b']);
    const p = emptyProject();
    p.levels.push({ ...p.levels[0], id: 'l1' });
    addWall(p, 'l1', { x: 0, y: 0 }, { x: 2, y: 0 });
    p.views = [view(), view({ level: 'l1' })];
    p.photos = [photo({ level: 'l1' })];
    removeLevel(p, 'l1');
    expect([p.views.length, p.photos.length]).toEqual([1, 0]);
  });
});
