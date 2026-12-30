import { strFromU8 } from 'fflate';
import * as THREE from 'three';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js';
import type { Model3d } from '../model/types';
import { makeModel, type Soup } from './model3d';
import type { ModelLook, ModelMaker } from './sh3d';

type Sampler = (u: number, v: number) => number;
const MAX_READ = 3_000_000;

/** Réduit une image à 64 × 64 et rend la couleur d'un point, u et v en répétition. */
function sampler(image: CanvasImageSource, flipY: boolean): Sampler | null {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const g = canvas.getContext('2d', { willReadFrequently: true });
  if (!g) return null;
  g.drawImage(image, 0, 0, 64, 64);
  const px = g.getImageData(0, 0, 64, 64).data;
  const wrap = (v: number) => Math.min(63, Math.floor((((v % 1) + 1) % 1) * 64));
  return (u, v) => {
    const i = (wrap(flipY ? 1 - v : v) * 64 + wrap(u)) * 4;
    return (px[i] << 16) | (px[i + 1] << 8) | px[i + 2];
  };
}

interface Look {
  color: number;
  glass: boolean;
  map: Sampler | null;
}
const tint = (map: number, color: number) => [16, 8, 0].reduce((s, k) => s | (Math.round((((map >> k) & 255) * ((color >> k) & 255)) / 255) << k), 0);

/** Met à plat un objet Three.js : une liste de triangles dans le repère du monde. */
function flatten(root: THREE.Object3D, look: (m: THREE.Material) => Look): Soup {
  const out: Soup = { pos: [], color: [], glass: [] };
  root.updateMatrixWorld(true);
  const looks = new Map<THREE.Material, Look>();
  const v = new THREE.Vector3();
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh || !mesh.visible) return;
    const geo = mesh.geometry;
    const pos = geo.getAttribute('position');
    const uv = geo.getAttribute('uv');
    const tone = geo.getAttribute('color');
    const index = geo.getIndex();
    const count = index ? index.count : pos.count;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    const groups = geo.groups.length && Array.isArray(mesh.material) ? geo.groups : [{ start: 0, count, materialIndex: 0 }];
    for (const g of groups) {
      const mat = mats[g.materialIndex ?? 0] ?? mats[0];
      let l = looks.get(mat);
      if (!l) looks.set(mat, (l = look(mat)));
      const end = Math.min(count, g.start + g.count);
      for (let i = g.start; i + 2 < end; i += 3) {
        if (out.color.length > MAX_READ) throw new Error('Cet objet est trop détaillé : simplifiez-le avant de l’importer.');
        const [a, b, c] = [0, 1, 2].map((k) => (index ? index.getX(i + k) : i + k));
        for (const k of [a, b, c]) {
          mesh.getVertexPosition(k, v).applyMatrix4(mesh.matrixWorld);
          out.pos.push(v.x, v.y, v.z);
        }
        let color = l.color;
        if (l.map && uv) color = tint(l.map((uv.getX(a) + uv.getX(b) + uv.getX(c)) / 3, (uv.getY(a) + uv.getY(b) + uv.getY(c)) / 3), color);
        if (tone && (mat as THREE.MeshStandardMaterial).vertexColors) color = tint(new THREE.Color(tone.getX(a), tone.getY(a), tone.getZ(a)).getHex(), color);
        out.color.push(color);
        out.glass.push(l.glass);
      }
    }
  });
  return out;
}

const seeThrough = (m: THREE.Material) => (m.transparent && m.opacity < 0.6) || ((m as THREE.MeshPhysicalMaterial).transmission ?? 0) > 0.4;

async function readGltf(name: string, data: ArrayBuffer): Promise<Model3d> {
  const [{ GLTFLoader }, { MeshoptDecoder }] = await Promise.all([import('three/examples/jsm/loaders/GLTFLoader.js'), import('three/examples/jsm/libs/meshopt_decoder.module.js')]);
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  let scene: THREE.Object3D;
  try {
    scene = (await loader.parseAsync(data, '')).scene;
  } catch (e) {
    const why = String(e instanceof Error ? e.message : e);
    if (/draco/i.test(why)) throw new Error('Ce fichier est compressé avec Draco : exportez-le sans compression.');
    throw new Error('Ce fichier 3D est illisible. Un .glb complet, avec ses textures, fonctionne le mieux.');
  }
  return makeModel(
    name,
    flatten(scene, (m) => {
      const s = m as THREE.MeshStandardMaterial;
      const image = s.map?.image as CanvasImageSource | undefined;
      return { color: s.color?.getHex() ?? 0xbbbbbb, glass: seeThrough(m), map: image ? sampler(image, s.map!.flipY) : null };
    }),
  );
}

interface Mtl {
  color: number;
  glass: boolean;
  map?: string;
}
function readMtl(text: string): Map<string, Mtl> {
  const out = new Map<string, Mtl>();
  let cur: Mtl | undefined;
  for (const raw of text.split(/\r?\n/)) {
    const [key, ...rest] = raw.trim().split(/\s+/);
    if (key === 'newmtl') out.set(rest.join(' '), (cur = { color: 0xbbbbbb, glass: false }));
    else if (!cur) continue;
    else if (key === 'Kd') cur.color = rest.slice(0, 3).reduce((s, v) => (s << 8) | Math.round(Math.max(0, Math.min(1, +v || 0)) * 255), 0);
    else if (key === 'd') cur.glass = +rest[rest.length - 1] < 0.6;
    else if (key === 'Tr') cur.glass = +rest[0] > 0.4;
    else if (key === 'map_Kd') cur.map = rest[rest.length - 1];
  }
  return out;
}

const decoder = new TextDecoder();
async function readObj(name: string, data: Uint8Array, near: (file: string) => Uint8Array | undefined, piece?: { dims: { w: number; d: number; h: number }; look: ModelLook; limit: number }): Promise<Model3d> {
  const text = decoder.decode(data);
  const mtl = new Map<string, Mtl>();
  for (const m of text.matchAll(/^mtllib\s+(.+?)\s*$/gm)) {
    const f = near(m[1]);
    if (f) for (const [k, v] of readMtl(decoder.decode(f))) mtl.set(k, v);
  }
  const maps = new Map<string, Sampler | null>();
  const load = async (f: Uint8Array | undefined) => {
    if (!f || typeof createImageBitmap !== 'function') return null;
    const image = await createImageBitmap(new Blob([f as BlobPart])).catch(() => null);
    const read = image && sampler(image, true);
    image?.close();
    return read;
  };
  for (const { map } of mtl.values()) if (map && !maps.has(map)) maps.set(map, await load(near(map)));
  const look = piece?.look;
  const cover = look?.texture ? await load(near('/' + look.texture)) : null;
  const root = new OBJLoader().parse(text);
  const q = look?.rotation;
  if (q) root.applyMatrix4(new THREE.Matrix4().set(q[0], q[1], q[2], 0, q[3], q[4], q[5], 0, q[6], q[7], q[8], 0, 0, 0, 0, 1));
  if (look?.mirrored) root.applyMatrix4(new THREE.Matrix4().makeScale(-1, 1, 1));
  const soup = flatten(root, (m) => {
    const l = mtl.get(m.name);
    const glass = l?.glass ?? false;
    const own = look?.materials.get(m.name) ?? (glass ? undefined : (look?.color ?? undefined));
    if (own !== undefined) return { color: own, glass, map: null };
    if (cover && !glass) return { color: 0xffffff, glass, map: cover };
    return { color: l?.color ?? 0xcfccc4, glass, map: l?.map ? (maps.get(l.map) ?? null) : null };
  });
  root.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
  return makeModel(name, soup, piece?.dims, piece?.limit);
}

/** Objet choisi par l'utilisateur : .glb, .gltf ou .obj (avec le .mtl et les images choisis en même temps). */
export async function readMeshFiles(files: { name: string; data: Uint8Array }[]): Promise<Model3d> {
  const main = files.find((f) => /\.(glb|gltf|obj)$/i.test(f.name));
  if (!main) throw new Error('Choisissez un objet 3D au format GLB, glTF ou OBJ.');
  const name = main.name.replace(/\.[^.]+$/, '').slice(0, 40) || 'Objet';
  const base = (s: string) => s.split(/[\\/]/).pop()!.toLowerCase();
  if (/\.obj$/i.test(main.name)) return readObj(name, main.data, (f) => files.find((x) => base(x.name) === base(f))?.data);
  return readGltf(name, main.data.slice().buffer);
}

/** Meubles d'un fichier Sweet Home 3D : modèles OBJ rangés dans le même zip. */
export const sh3dModel: ModelMaker = async (name, path, files, dims, look) => {
  const data = files[path] ?? files[decodeURIComponent(path)];
  if (!data || data.length > 12_000_000) return null;
  // Souvent sans extension ; les modèles 3DS, DAE et KMZ ne contiennent pas de lignes de sommets.
  if (/\.(3ds|dae|kmz|zip)$/i.test(path) || !/^v\s+-?[\d.]/m.test(strFromU8(data.subarray(0, 20_000), true))) return null;
  const dir = path.includes('/') ? path.slice(0, path.lastIndexOf('/') + 1) : '';
  return readObj(name, data, (f) => (f[0] === '/' ? files[f.slice(1)] : files[dir + f.replace(/^\.\//, '')]), { dims, look, limit: Math.round(Math.max(500, Math.min(5000, 3500 * Math.max(dims.w, dims.d, dims.h)))) });
};
