import { strFromU8, unzipSync } from 'fflate';
import { catalogEntry, ROOM_CHIPS, WALL_DEFAULTS } from '../model/catalog';
import { add, dist, mul, pointInPolygon, polygonArea, projectOnWall, rotatePoint, wallDir, wallLength, wallNormal } from '../model/geometry';
import { addItem, addOpening, addRoom, addStair, addWall, clampOffset } from '../model/ops';
import type { FloorMaterial, Item, Model3d, OpeningKind, Project, Pt, Room, Wall } from '../model/types';
import { emptyProject, uid } from '../model/types';
import { parseXml, type Xml } from './xml';

/** Réglages du meuble dans Sweet Home 3D, appliqués à son modèle. */
export interface ModelLook {
  rotation: number[] | null;
  mirrored: boolean;
  color: number | null;
  /** Image du zip posée sur tout le meuble. */
  texture: string | null;
  /** Couleurs changées matière par matière. */
  materials: Map<string, number>;
}
/** Fabrique un objet 3D depuis les fichiers du zip ; null si le format n'est pas lu. */
export type ModelMaker = (name: string, path: string, files: Record<string, Uint8Array>, dims: { w: number; d: number; h: number }, look: ModelLook) => Promise<Model3d | null>;

export interface Sh3dResult {
  project: Project;
  /** Ouvertures sans mur, meubles sans forme, éléments non repris. */
  skipped: number;
  /** Meubles gardés comme simples volumes. */
  boxes: number;
}

const cm = (v: string | undefined, or = 0) => {
  const x = parseFloat(v ?? '');
  return Number.isFinite(x) ? Math.round(x * 10) / 1000 : or;
};
const deg = (v: string | undefined) => ((Math.round(((parseFloat(v ?? '0') || 0) * 1800) / Math.PI) / 10) % 360) + 0;
const plain = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** Mots reconnus dans l'identifiant ou le nom, dans l'ordre : le plus précis d'abord. */
const FURNITURE: [RegExp, string | ((i: { w: number; d: number }) => string)][] = [
  [/bed.?side|night.?(stand|table)|chevet/, 'nightstand'],
  [/tv.?(unit|stand|table)|meuble tv/, 'tv-unit'],
  [/office.?chair|desk.?chair|chaise de bureau|fauteuil de bureau/, 'office-chair'],
  [/arm.?chair|fauteuil/, 'armchair'],
  [/coffee.?table|low.?table|table basse/, 'coffee-table'],
  [/\b(sofa|couch|canape)/, 'sofa'],
  [/crib|cradle|berceau|bunk|superpose/, ''],
  [/\b(bed\d*x?\d*|lit)\b|double.?bed|single.?bed/, (i) => (Math.min(i.w, i.d) >= 1.2 ? 'bed-double' : 'bed-single')],
  [/wardrobe|armoire|dressing|penderie/, 'wardrobe'],
  [/chest|dresser|commode/, 'dresser'],
  [/book.?case|bibliotheque|shelving|etagere/, 'bookcase'],
  [/\b(chair|chaise)\b/, 'chair'],
  [/\b(desk|bureau)\b/, 'desk'],
  [/dining.?table|table a manger|\btable\b/, 'dining-table'],
  [/fridge|refrigerat|freezer|congelateur/, 'fridge'],
  [/dish.?washer|lave.?vaisselle/, ''],
  [/clothes.?washer|washing.?machine|lave.?linge/, 'washer'],
  [/\b(oven|cooker|stove|four|cuisiniere|gaziniere)\b/, 'hob'],
  [/kitchen.?sink|\b(sink|evier)\b/, 'sink-unit'],
  [/hand.?basin|lave.?main/, 'handbasin'],
  [/wash.?basin|vanity|lavabo|vasque/, 'basin'],
  [/toilet|\bwc\b/, 'toilet'],
  [/shower|douche/, 'shower'],
  [/bath.?tub|\bbath\b|baignoire/, 'bathtub'],
  [/radiator|radiateur|convect/, 'radiator'],
  [/water.?heater|chauffe.?eau|ballon/, 'water-heater'],
  [/ceiling.?(lamp|light)|plafonnier/, 'elec-plafonnier'],
  [/pendant|suspension|lustre|chandelier/, 'elec-suspension'],
  [/wall.?(lamp|uplight|light)|applique/, 'elec-applique'],
  [/\b(rug|carpet|tapis)\b/, 'rug'],
  [/\b(plant|plante)\b/, 'plant'],
];

function openingKind(text: string, w: number, sill: number, h: number): OpeningKind {
  if (/garage/.test(text)) return 'garage-door';
  if (/french.?window|porte.?fenetre/.test(text)) return 'french-window';
  const window = /window|fenetre|velux|lucarne|hublot/.test(text) || sill > 0.25;
  if (window) return sill < 0.15 && h > 1.8 ? 'french-window' : 'window';
  if (/slid|coulissant/.test(text)) return 'sliding-door';
  if (/front|entree|entrance/.test(text)) return 'entry-door';
  if (/opening|opened.?hole|passage|ouverture|arch|frame|baie libre/.test(text)) return 'passage';
  return /double/.test(text) || w > 1.25 ? 'double-door' : 'door';
}

function floorFor(name: string): FloorMaterial {
  const n = plain(name);
  if (/cuisine|kitchen|bain|bath|douche|shower|wc|toilet|entree|hall|buanderie|laundry/.test(n)) return 'tile';
  return /garage|cave|cellar|atelier|local/.test(n) ? 'concrete' : 'oak';
}

/** Un mur en arc devient une suite de segments. */
export function arcPoints(a: Pt, b: Pt, extent: number): Pt[] {
  if (Math.abs(extent) < 0.02) return [a, b];
  const angle = Math.abs(extent) > Math.PI ? -(Math.PI + extent) / 2 : (Math.PI - extent) / 2;
  const off = (-Math.tan(angle) * dist(a, b)) / 2;
  const dir = Math.atan2(a.x - b.x, b.y - a.y);
  const center = { x: (a.x + b.x) / 2 + off * Math.cos(dir), y: (a.y + b.y) / 2 + off * Math.sin(dir) };
  const count = Math.max(3, Math.ceil(Math.abs(extent) / (Math.PI / 12)));
  const turn = (extent * 180) / Math.PI / count;
  // Le signe de l'arc dépend du sens de tracé : on garde le côté qui retombe sur l'autre bout.
  const sign = dist(rotatePoint(a, center, turn * count), b) <= dist(rotatePoint(a, center, -turn * count), b) ? 1 : -1;
  return [a, ...Array.from({ length: count - 1 }, (_, i) => rotatePoint(a, center, sign * turn * (i + 1))), b];
}

const pieceTags = new Set(['pieceOfFurniture', 'doorOrWindow', 'light', 'shelfUnit']);

/** Lit un fichier Sweet Home 3D (version 5.3 et suivantes, qui contiennent Home.xml). */
export async function readSh3d(bytes: Uint8Array, name: string, maker?: ModelMaker): Promise<Sh3dResult> {
  let files: Record<string, Uint8Array>;
  try {
    files = unzipSync(bytes);
  } catch {
    throw new Error('Ce fichier Sweet Home 3D est illisible ou incomplet.');
  }
  if (!files['Home.xml']) throw new Error(files.Home ? 'Fichier Sweet Home 3D trop ancien : ouvrez-le dans Sweet Home 3D 5.3 ou plus récent, puis enregistrez-le à nouveau.' : 'Ce fichier Sweet Home 3D est illisible ou incomplet.');
  let home: Xml;
  try {
    home = parseXml(strFromU8(files['Home.xml']));
  } catch {
    throw new Error('Ce fichier Sweet Home 3D est illisible ou incomplet.');
  }

  const p = emptyProject(name || 'Projet importé');
  let skipped = 0;
  let boxes = 0;
  const wallHeight = cm(home.at.wallHeight, 2.5);
  const of = (tag: string) => home.kids.filter((k) => k.tag === tag);

  const levels = of('level').sort((a, b) => cm(a.at.elevation) - cm(b.at.elevation) || +(a.at.elevationIndex ?? 0) - +(b.at.elevationIndex ?? 0));
  const ids = new Map<string, string>();
  if (levels.length) {
    p.levels = levels.map((l, i) => {
      ids.set(l.at.id, `l${i}`);
      return { id: `l${i}`, name: l.at.name || `Niveau ${i}`, elevation: cm(l.at.elevation), height: cm(l.at.height, wallHeight), slab: cm(l.at.floorThickness, 0.2) };
    });
  } else p.levels[0].height = wallHeight;
  const levelOf = (n: Xml) => ids.get(n.at.level) ?? p.levels[0].id;
  const heightOf = (id: string) => p.levels.find((l) => l.id === id)!.height;

  for (const [i, n] of of('room').entries()) {
    const points = n.kids.filter((k) => k.tag === 'point').map((k) => ({ x: cm(k.at.x), y: cm(k.at.y) }));
    if (points.length < 3 || polygonArea(points) < 0.05) {
      skipped++;
      continue;
    }
    const label = n.at.name || 'Pièce';
    addRoom(p, levelOf(n), label, points, floorFor(label), 'existing', ROOM_CHIPS[i % ROOM_CHIPS.length].color);
  }

  for (const n of of('wall')) {
    const level = levelOf(n);
    const a = { x: cm(n.at.xStart), y: cm(n.at.yStart) };
    const b = { x: cm(n.at.xEnd), y: cm(n.at.yEnd) };
    if (dist(a, b) < 0.02) {
      skipped++;
      continue;
    }
    const thickness = Math.max(0.02, cm(n.at.thickness, 0.1));
    const height = cm(n.at.height, heightOf(level));
    const pts = arcPoints(a, b, parseFloat(n.at.arcExtent ?? '0') || 0);
    for (let i = 1; i < pts.length; i++) {
      const w = addWall(p, level, pts[i - 1], pts[i], 'partition', 'existing', { thickness, ...(Math.abs(height - heightOf(level)) > 0.005 ? { height } : {}) });
      const sides = roomSides(p, w);
      w.kind = wallKind(w, sides);
      for (const [side, color] of [[1, n.at.rightSideColor], [-1, n.at.leftSideColor]] as const) {
        if (!color) continue;
        const cover = { key: `paint:#${color.slice(-6).toLowerCase()}` };
        const room = side > 0 ? sides[0] : sides[1];
        if (room) (room.covers ??= {})[w.id] = cover;
        else (w.covers ??= {})[side > 0 ? 'front' : 'back'] = cover;
      }
    }
  }

  for (const n of of('dimensionLine')) {
    const a = { x: cm(n.at.xStart), y: cm(n.at.yStart) };
    const b = { x: cm(n.at.xEnd), y: cm(n.at.yEnd) };
    // Les cotes verticales n'existent que dans la vue 3D de Sweet Home 3D.
    if (dist(a, b) < 0.01 || cm(n.at.elevationStart) !== cm(n.at.elevationEnd)) skipped++;
    else p.dims.push({ id: uid('d'), level: levelOf(n), a, b, offset: cm(n.at.offset) });
  }
  for (const n of of('label')) {
    const text = (n.kids.find((k) => k.tag === 'text')?.text || n.at.text || '').trim();
    if (text) p.notes.push({ id: uid('n'), level: levelOf(n), x: cm(n.at.x), y: cm(n.at.y), text });
  }
  const compass = of('compass')[0];
  if (compass) {
    p.north = deg(compass.at.northDirection);
    if (compass.at.latitude) p.latitude = deg(compass.at.latitude);
  }

  const pieces: Xml[] = [];
  const collect = (list: Xml[], level?: string) => {
    for (const n of list) {
      const own = n.at.level ?? level;
      if (n.at.visible === 'false') continue;
      if (n.tag === 'furnitureGroup') collect(n.kids, own);
      else if (pieceTags.has(n.tag)) pieces.push(own ? { ...n, at: { ...n.at, level: own } } : n);
    }
  };
  collect(home.kids);
  skipped += of('polyline').length;

  const made = new Map<string, Model3d | null>();
  // Les gros meubles d'abord : si la place manque, seuls les bibelots deviennent de simples volumes.
  const reach = (n: Xml) => Math.max(cm(n.at.width), cm(n.at.depth), cm(n.at.height));
  pieces.sort((a, b) => reach(b) - reach(a));
  let room = 2_600_000;
  for (const n of pieces) {
    const level = levelOf(n);
    const at = { x: cm(n.at.x), y: cm(n.at.y) };
    const size = { w: Math.max(0.01, cm(n.at.width)), d: Math.max(0.01, cm(n.at.depth)), h: Math.max(0.01, cm(n.at.height)) };
    const text = plain(`${(n.at.catalogId ?? '').replace(/^.*#/, '').replace(/([a-z])([A-Z])/g, '$1 $2')} ${n.at.name ?? ''}`);
    const rotation = deg(n.at.angle);
    const elevation = cm(n.at.elevation);

    // Points de lumière invisibles, propres au rendu de Sweet Home 3D.
    if (/light ?source/.test(text)) continue;
    if (n.tag === 'doorOrWindow') {
      if (!placeDoor(p, n, level, at, size, elevation, rotation, text)) skipped++;
      continue;
    }
    if (n.at.staircaseCutOutShape || /staircase|escalier/.test(text)) {
      // Nos escaliers montent dans leur longueur, ceux de Sweet Home 3D dans leur profondeur.
      const long = size.d >= size.w;
      const spiral = /spiral|colima|helico/.test(text);
      addStair(p, level, at.x, at.y, {
        w: long ? size.d : size.w,
        d: long ? size.w : size.d,
        rotation: long ? rotation - 90 : rotation,
        shape: spiral || Math.min(size.w, size.d) > 1.5 ? 'half' : 'straight',
        steps: Math.max(3, Math.round(size.h / 0.18)),
      });
      continue;
    }
    const color = n.at.color ? `#${n.at.color.slice(-6).toLowerCase()}` : undefined;
    const extra: Partial<Item> = { ...size, elevation, rotation, label: n.at.name || undefined };
    const rule = FURNITURE.find(([re]) => re.test(text))?.[1];
    const kind = typeof rule === 'function' ? rule(size) : rule;
    if (kind && near(size, kind)) {
      addItem(p, level, kind, at.x, at.y, 'existing', { ...extra, color: color ?? catalogEntry(kind).color });
      continue;
    }
    const price = parseFloat(n.at.price ?? '');
    const spin = n.at.modelRotation?.trim().split(/\s+/).map(Number);
    const texture = n.kids.find((k) => k.tag === 'texture' && !k.at.attribute)?.at.image ?? null;
    const materials = new Map(n.kids.filter((k) => k.tag === 'material' && k.at.color).map((k) => [k.at.name, parseInt(k.at.color.slice(-6), 16)]));
    const key = [n.at.model, n.at.modelRotation, n.at.modelMirrored, n.at.color, texture, ...[...materials].flat()].join('|');
    let model = made.get(key);
    if (model === undefined && n.at.model && maker && room > 0) {
      try {
        model = await maker(n.at.name || 'Objet', n.at.model, files, size, {
          rotation: spin?.length === 9 && spin.every(Number.isFinite) ? spin : null,
          mirrored: n.at.modelMirrored === 'true',
          color: color ? parseInt(color.slice(1), 16) : null,
          texture,
          materials,
        });
      } catch {
        model = null;
      }
      made.set(key, model);
      if (model) {
        (p.models ??= []).push(model);
        room -= model.parts.reduce((s, x) => s + x.data.length, 0);
      }
    }
    if (!model) boxes++;
    addItem(p, level, 'custom', at.x, at.y, 'existing', { ...extra, color: model ? undefined : (color ?? catalogEntry('custom').color), cost: Number.isFinite(price) ? price : 0, ...(model ? { model: model.id } : {}) });
  }
  if (!p.walls.length && !p.rooms.length && !p.items.length) throw new Error('Ce projet Sweet Home 3D est vide.');
  return { project: p, skipped, boxes };
}

/** Un article du catalogue très différent des cotes du fichier serait méconnaissable. */
function near(s: { w: number; d: number; h: number }, kind: string): boolean {
  const e = catalogEntry(kind);
  const ok = (a: number, b: number) => a / b < 2.6 && b / a < 2.6;
  return kind === 'rug' || kind === 'plant' || kind.startsWith('elec-') || (ok(s.w, e.w) && ok(s.d, e.d) && ok(s.h, e.h));
}

/** Pièces bordées par le mur : du côté de sa normale (sa droite, en suivant le tracé), puis de l'autre. */
function roomSides(p: Project, w: Wall): (Room | undefined)[] {
  const mid = add(w.a, mul(wallDir(w), wallLength(w) / 2));
  const rooms = p.rooms.filter((r) => r.level === w.level);
  return [1, -1].map((s) => {
    const q = add(mid, mul(wallNormal(w), s * (w.thickness / 2 + 0.15)));
    return rooms.find((r) => pointInPolygon(q, r.points));
  });
}

function wallKind(w: Wall, rooms: (Room | undefined)[]): Wall['kind'] {
  const sides = rooms.filter(Boolean).length;
  if (sides === 1 && w.thickness > 0.12) return 'exterior';
  if (!sides && w.thickness >= 0.2) return 'exterior';
  return w.thickness >= WALL_DEFAULTS.bearing.thickness ? 'bearing' : 'partition';
}

function placeDoor(p: Project, n: Xml, level: string, at: Pt, size: { w: number; d: number; h: number }, sill: number, rotation: number, text: string): boolean {
  let best: { wall: Wall; t: number; score: number } | null = null;
  for (const wall of p.walls) {
    if (wall.level !== level) continue;
    const q = projectOnWall(wall, at);
    // Une porte dessinée ouverte a son centre loin du mur : son dos le touche encore.
    if (q.distance > wall.thickness / 2 + size.d / 2 + 0.05) continue;
    const d = wallDir(wall);
    const r = (rotation * Math.PI) / 180;
    // À la jonction de deux murs, la porte appartient à celui dont elle suit la direction.
    const skew = 1 - Math.abs(d.x * Math.cos(r) + d.y * Math.sin(r));
    const score = q.distance + skew * 2;
    if (!best || score < best.score) best = { wall, t: dist(wall.a, q.point), score };
  }
  if (!best) return false;
  const { wall, t } = best;
  const width = Math.min(size.w, wallLength(wall));
  const front = rotatePoint({ x: 0, y: 1 }, { x: 0, y: 0 }, rotation);
  const right = rotatePoint({ x: 1, y: 0 }, { x: 0, y: 0 }, rotation);
  const sash = n.kids.find((k) => k.tag === 'sash');
  const inward = !sash || -Math.sin(parseFloat(sash.at.endAngle ?? '-1.57')) >= 0;
  const nrm = wallNormal(wall);
  const dir = wallDir(wall);
  const swing = mul(front, inward ? 1 : -1);
  const onRight = !!sash && parseFloat(sash.at.xAxis ?? '0') > 0.5;
  const hingeAt = mul(right, onRight ? 1 : -1);
  addOpening(p, wall, clampOffset(wall, t, width), openingKind(text, size.w, sill, size.h), 'existing', {
    width,
    height: size.h,
    sill,
    flip: swing.x * nrm.x + swing.y * nrm.y < 0,
    hinge: hingeAt.x * dir.x + hingeAt.y * dir.y > 0,
  });
  return true;
}

