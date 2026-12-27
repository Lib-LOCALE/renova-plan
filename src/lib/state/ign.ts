import { bounds, dist, projectOnWall, rotatePoint } from '../model/geometry';
import { builtPoints, setPlot } from '../model/ops';
import type { Project, Pt } from '../model/types';

export interface Parcel {
  name: string;
  city: string;
  latitude: number;
  /** Contour en mètres, nord en haut, centré sur la parcelle. */
  points: Pt[];
}

type Ring = [number, number][];

async function json(url: string) {
  const r = await fetch(url, { signal: AbortSignal.timeout(12000) });
  if (!r.ok) throw new Error(String(r.status));
  return r.json();
}

/** Contour géographique vers mètres : x vers l'est, y vers le sud. */
export function ringToMeters(ring: Ring): { points: Pt[]; latitude: number } {
  const lon = ring.reduce((s, c) => s + c[0], 0) / ring.length;
  const latitude = ring.reduce((s, c) => s + c[1], 0) / ring.length;
  const kx = 111320 * Math.cos((latitude * Math.PI) / 180);
  let points = ring.map(([x, y]) => ({ x: (x - lon) * kx, y: (latitude - y) * 111132 }));
  if (dist(points[0], points.at(-1)!) < 0.01) points = points.slice(0, -1);
  // Le cadastre ajoute des points le long des lignes droites : on ne garde que les vrais angles.
  for (let i = 0; i < points.length && points.length > 4; ) {
    const a = points[(i + points.length - 1) % points.length];
    const b = points[(i + 1) % points.length];
    if (projectOnWall({ a, b }, points[i]).distance < 0.12) points.splice(i, 1);
    else i++;
  }
  const b = bounds(points);
  const c = { x: b.minX + b.w / 2, y: b.minY + b.h / 2 };
  return { points: points.map((q) => ({ x: q.x - c.x, y: q.y - c.y })), latitude };
}

/** Cherche la parcelle d'une adresse : service public de l'IGN, sans compte. Null si rien n'est trouvé. */
export async function findParcel(address: string): Promise<Parcel | null> {
  const place = (await json(`https://data.geopf.fr/geocodage/search?index=address&limit=1&q=${encodeURIComponent(address)}`)).features?.[0];
  if (!place) return null;
  const geom = encodeURIComponent(JSON.stringify({ type: 'Point', coordinates: place.geometry.coordinates }));
  const parcel = (await json(`https://apicarto.ign.fr/api/cadastre/parcelle?geom=${geom}`)).features?.[0];
  const polygons: Ring[][] = parcel?.geometry?.type === 'Polygon' ? [parcel.geometry.coordinates] : (parcel?.geometry?.coordinates ?? []);
  const ring = polygons.map((q) => q[0]).sort((a, b) => b.length - a.length)[0];
  if (!ring || ring.length < 4) return null;
  const { section = '', numero = '' } = parcel.properties ?? {};
  return { ...ringToMeters(ring), name: `${section} ${numero}`.trim(), city: place.properties?.city ?? '' };
}

/** Pose la parcelle autour de la maison, tournée selon le nord du projet. */
export function applyParcel(p: Project, parcel: Parcel) {
  const pts = builtPoints(p, p.levels[0].id);
  const b = pts.length ? bounds(pts) : p.plot ? bounds(p.plot.points) : { minX: 0, minY: 0, w: 0, h: 0 };
  const c = { x: b.minX + b.w / 2, y: b.minY + b.h / 2 };
  const placed = parcel.points.map((q) => rotatePoint({ x: q.x + c.x, y: q.y + c.y }, c, p.north));
  setPlot(p, placed, p.plot?.surface ?? 'grass', parcel.name || undefined);
  p.latitude = Math.round(parcel.latitude * 10) / 10;
}
