import { strToU8, zipSync } from 'fflate';
import { describe, expect, test } from 'vitest';
import { cp1252, projectDxf } from '../src/lib/exchange/dxf';
import { sh3dModel } from '../src/lib/exchange/mesh';
import { bakeModel, makeModel, type Soup } from '../src/lib/exchange/model3d';
import { findScale } from '../src/lib/exchange/pdf';
import { arcPoints, readSh3d } from '../src/lib/exchange/sh3d';
import { parseXml } from '../src/lib/exchange/xml';
import { dist } from '../src/lib/model/geometry';
import { parseProject } from '../src/lib/model/migrate';
import { sampleHouseWithGarden } from '../src/lib/model/templates';
import { tinySh3d } from './fixtures';

describe('Sweet Home 3D', () => {
  test('XML : attributs, entités, commentaires et texte', () => {
    const x = parseXml(`<?xml version="1.0"?><!-- <a/> --><a n='l&apos;&#233;t&#xe9;'><b/><c>1 &lt; 2 &amp; <![CDATA[<3>]]></c></a>`);
    expect(x.at.n).toBe('l’été'.replace('’', "'"));
    expect(x.kids.map((k) => k.tag)).toEqual(['b', 'c']);
    expect(x.kids[1].text).toBe('1 < 2 & <3>');
    expect(() => parseXml('<a><b></a>')).toThrow();
  });

  test('murs, pièce, porte, meubles et modèle inclus', async () => {
    const { project: p, skipped, boxes } = await readSh3d(tinySh3d(), 'Studio', sh3dModel);
    expect([p.walls.length, p.rooms.length, p.openings.length, skipped, boxes]).toEqual([4, 1, 1, 0, 0]);
    expect(p.walls.every((w) => w.kind === 'exterior' && w.thickness === 0.2)).toBe(true);
    expect(p.openings[0].wall).toBe(p.walls[0].id);
    expect(p.north).toBeCloseTo(45, 1);
    expect(p.notes[0].text).toBe('Studio & coin nuit');
    const totem = p.items.find((i) => i.model)!;
    expect([totem.x, totem.y, totem.w, totem.h]).toEqual([4, 3, 0.4, 1.6]);
    // Le projet se relit tel quel après enregistrement.
    expect(parseProject(JSON.stringify(p)).models).toEqual(p.models);
  });

  test('la couleur d’un mur va du bon côté', async () => {
    const { project: p } = await readSh3d(tinySh3d(), 'Studio');
    const painted = [...p.rooms.flatMap((r) => Object.values(r.covers ?? {})), ...p.walls.flatMap((w) => Object.values(w.covers ?? {}))].filter(Boolean);
    expect(painted.map((c) => c!.key)).toEqual(['paint:#88aacc']);
  });

  test('ouverture sans mur : comptée, pas perdue en silence', async () => {
    const { skipped } = await readSh3d(tinySh3d("<doorOrWindow name='Porte' x='2000' y='2000' width='90' depth='10' height='200'/>"), 'x');
    expect(skipped).toBe(1);
  });

  test('fichier abîmé ou trop ancien : message clair', async () => {
    await expect(readSh3d(strToU8('bonjour'), 'x')).rejects.toThrow('illisible');
    await expect(readSh3d(zipSync({ Home: strToU8('x') }), 'x')).rejects.toThrow('trop ancien');
  });

  test('mur en arc : points à égale distance du centre', () => {
    const pts = arcPoints({ x: 0, y: 0 }, { x: 4, y: 0 }, Math.PI);
    expect(pts.length).toBeGreaterThan(6);
    for (const q of pts) expect(dist(q, { x: 2, y: 0 })).toBeCloseTo(2, 3);
  });
});

/** Boîte de w × h × d, hauteur vers le haut, en unités du fichier. */
function boxSoup(w: number, h: number, d: number): Soup {
  const v = [[0, 0, 0], [w, 0, 0], [w, 0, d], [0, 0, d], [0, h, 0], [w, h, 0], [w, h, d], [0, h, d]];
  const quads = [[0, 1, 2, 3], [4, 7, 6, 5], [0, 4, 5, 1], [1, 5, 6, 2], [2, 6, 7, 3], [3, 7, 4, 0]];
  const s: Soup = { pos: [], color: [], glass: [] };
  for (const [a, b, c, e] of quads) for (const t of [[a, b, c], [a, c, e]]) {
    for (const i of t) s.pos.push(...v[i]);
    s.color.push(0x336699);
    s.glass.push(false);
  }
  return s;
}

describe('objets 3D', () => {
  test('cotes en mètres, même si le fichier est en centimètres ou en millimètres', () => {
    for (const k of [1, 100, 1000]) {
      const m = makeModel('Meuble', boxSoup(1.2 * k, 0.8 * k, 0.6 * k));
      expect([m.w, m.h, m.d].map((x) => +x.toFixed(2))).toEqual([1.2, 0.8, 0.6]);
    }
  });

  test('posé au sol, aux cotes demandées', () => {
    const m = makeModel('Meuble', boxSoup(1, 1, 1));
    const { pos } = bakeModel(m, { id: 'i', level: 'l0', kind: 'custom', x: 5, y: 3, w: 2, d: 1, h: 0.5, rotation: 90, status: 'existing', cost: 0 } as never, 0.2, 'i')[0] as unknown as { pos: number[] };
    const axis = (k: number) => Array.from(pos).filter((_, i) => i % 3 === k);
    const span = (k: number) => [Math.min(...axis(k)), Math.max(...axis(k))].map((x) => +x.toFixed(2));
    expect(span(0)).toEqual([4.5, 5.5]);
    expect(span(1)).toEqual([0.2, 0.7]);
    expect(span(2)).toEqual([2, 4]);
  });
});

describe('DXF', () => {
  const lines = (dxf: string) => dxf.trimEnd().split(/\r?\n/);
  test('paires code et valeur bien formées, calques déclarés', () => {
    const dxf = projectDxf(sampleHouseWithGarden(), { phase: 'after' });
    const l = lines(dxf);
    expect(l.length % 2).toBe(0);
    const pairs = Array.from({ length: l.length / 2 }, (_, i) => [l[2 * i].trim(), l[2 * i + 1]]);
    expect(pairs.every(([c]) => /^\d+$/.test(c))).toBe(true);
    expect(pairs.at(-1)).toEqual(['0', 'EOF']);
    const declared = new Set(pairs.flatMap(([c, v], i) => (c === '2' && pairs[i - 1]?.[1] === 'LAYER' ? [v] : [])));
    for (const [c, v] of pairs) if (c === '8') expect(declared).toContain(v);
    expect(dxf).not.toMatch(/NaN|undefined|Infinity/);
  });
  test('accents lisibles par les logiciels de dessin', () => {
    expect([...cp1252('é€’漢')]).toEqual([0xe9, 0x80, 0x92, 63]);
  });
});

test('PDF : échelle lue sur la feuille, sans deviner entre plusieurs', () => {
  expect(findScale('Plan du RDC — Éch. 1/50')).toBe(50);
  expect(findScale('Échelle 1 : 100, A3')).toBe(100);
  expect(findScale('Façade 1/100, détail 1/20')).toBeNull();
  expect(findScale('Le 1/12/2026, lot 1/3, 01/100')).toBeNull();
});
