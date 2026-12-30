import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { catalogEntry, isElectrical, isGateKind, isGlazedKind, isOutdoorWall } from '../model/catalog';
import { add, bounds, centroid, dist, mul, pointInPolygon, projectOnWall, signedArea, solidSpans, subtractConvex, wallDir, wallLength, wallNormal, wallOpenings, endExtension, rotatePoint } from '../model/geometry';
import { ceilingPans, lift, openWells, planeAt, ROOF_WINDOW, roofBase, roofOver, roofPans, roofPlanes, roofRect, roofWindow, splitByPlanes, stairRect, wellRails, wellsOf } from '../model/roof';
import type { Item, Level, Model3d, Opening, OutdoorZone, Phase, Project, Pt, Ref, Roof, Room, Stair, Texture, Wall, WallCover } from '../model/types';
import { sunAt, type Season } from '../model/sun';
import { visibleIn } from '../model/types';
import { DIFFUSERS, isLit, litLamps, TONES, toneOf } from '../model/lamps';
import { bakeModel } from '../exchange/model3d';
import { buildItem } from './furniture';
import { Mesher, type Baked, type Faces } from './mesher';
import { photoTexture, surfaceTexture, turned } from './textures';
import { textureOf, wallParts, type WallPart } from '../model/covers';

/** Place de l'œil et point regardé, en mètres. */
export interface Pose { eye: [number, number, number]; target: [number, number, number] }
export type ViewMode = 'model' | 'exploded' | 'level' | 'exterior' | 'top' | 'walk';

/** Rendu d'une élévation : couleurs réelles, lavis clair ou trait seul. */
export type DrawStyle = 'color' | 'wash' | 'line';

export interface SceneOptions {
  phase: Phase;
  mode: ViewMode;
  level: string;
  cut: number;
  hour: number;
  season: Season;
  furniture: boolean;
  electrical?: boolean;
  tint: boolean;
  /** Portes fermées : une porte entrouverte cacherait le mur dessiné. */
  shut?: boolean;
  /** Nuit tombée : seules les lampes posées éclairent. */
  night?: boolean;
}

export interface SceneLabel {
  id: string;
  text: string;
  sub?: string;
  kind: 'room' | 'tag' | 'flag';
  pos: THREE.Vector3;
}

const FLOOR_KEYS: Record<string, string> = { oak: 'oak', tile: 'tile', slate: 'slate', concrete: 'concrete', terracotta: 'terracotta', carpet: 'carpet', vinyl: 'vinyl' };
const EYE = 1.6;
/** Au-delà, une carte graphique modeste n'a plus de place pour les ombres et les textures. */
const MAX_LAMPS = 8;
/** Lumens ramenés à l'exposition de la maquette : un plafonnier éclaire bien une pièce de 15 m². */
const CANDELA = 1 / 170;

type Skin = Record<'front' | 'back', WallPart[] | null>;

export class HouseScene {
  renderer: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(36, 1, 0.08, 400);
  controls: OrbitControls;
  private root: THREE.Group | null = null;
  private mats = new Map<string, THREE.Material>();
  private sun = new THREE.DirectionalLight(0xfff0dc, 2.5);
  private dirty = true;
  private raf = 0;
  private obs: ResizeObserver;
  private keys = new Set<string>();
  private walkYaw = 0;
  private walkPitch = 0;
  private collide: { a: Pt; b: Pt }[] = [];
  private lastT = 0;
  private center = new THREE.Vector3(5, 1.2, 4);
  private radius = 9;
  /** Demi-dimensions de la maquette, et sa hauteur. */
  private size = { x: 4, y: 2.5, z: 3 };
  private opts: SceneOptions | null = null;
  private photos: Texture[] = [];
  private models: Model3d[] = [];
  private lamps = new THREE.Group();
  private halo: THREE.Texture | null = null;
  private hidden = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  private shadowOnly: THREE.ShadowMaterial | null = null;
  labels: SceneLabel[] = [];
  onFrame: (() => void) | null = null;
  /** Même maquette dans un autre état, vue par la même caméra. */
  twin: HouseScene | null = null;
  private following = false;
  private overlay = new THREE.Group();
  /** Gardés d'un survol à l'autre : les recréer recompilerait leur shader à chaque fois. */
  private overlayMats = new Map<string, THREE.Material>();
  private lastLevel = '';
  private inset = { left: 0, right: 0, top: 0, bottom: 0 };
  /** Décalage de l'image en cours, puis celui à atteindre. */
  private shift = { x: 0, y: 0 };
  private shiftTo = { x: 0, y: 0 };
  /** Meubles déjà modélisés : seul celui qui bouge est recalculé. */
  private baked = new Map<string, Baked>();

  constructor(private host: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    // Les ombres ne changent qu'avec la maquette ou le soleil, pas quand on tourne autour.
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1;
    host.prepend(this.renderer.domElement);
    const pm = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.42;
    pm.dispose();
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.025;
    this.sun.shadow.radius = 3;
    this.scene.add(this.sun, this.sun.target, this.overlay, this.lamps);
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.12;
    this.controls.maxPolarAngle = Math.PI * 0.495;
    this.controls.addEventListener('change', () => this.invalidate());
    this.obs = new ResizeObserver(() => this.resize());
    this.obs.observe(host);
    this.resize();
    const el = this.renderer.domElement;
    el.addEventListener('pointerdown', this.down);
    window.addEventListener('keydown', this.keyDown);
    window.addEventListener('keyup', this.keyUp);
    this.raf = requestAnimationFrame(this.loop);
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    this.obs.disconnect();
    window.removeEventListener('keydown', this.keyDown);
    window.removeEventListener('keyup', this.keyUp);
    this.renderer.domElement.removeEventListener('pointerdown', this.down);
    this.clearRoot();
    this.clearOverlay();
    this.overlayMats.forEach((m) => m.dispose());
    this.mats.forEach((m) => m.dispose());
    this.clearLamps();
    this.halo?.dispose();
    this.hidden.dispose();
    this.shadowOnly?.dispose();
    this.scene.environment?.dispose();
    this.sun.shadow.dispose();
    this.controls.dispose();
    this.renderer.dispose();
    // Sans cela, chaque passage plan / 3D garderait un contexte graphique ouvert (16 au maximum).
    this.renderer.forceContextLoss();
    this.renderer.domElement.remove();
  }

  invalidate() {
    this.dirty = true;
  }

  private resize() {
    const w = this.host.clientWidth || 1;
    const h = this.host.clientHeight || 1;
    this.renderer.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.fov = w / h < 0.9 ? 52 : 36;
    this.aim(true);
  }

  /** Réserve la place des panneaux flottants : la maquette se centre dans ce qui reste. */
  setInsets(inset: { left: number; right: number; top: number; bottom: number }) {
    this.inset = { ...inset };
    this.aim(!this.opts || matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  private aim(now = false) {
    const i = this.inset;
    this.shiftTo = this.opts?.mode === 'walk' ? { x: 0, y: 0 } : { x: (i.right - i.left) / 2, y: (i.bottom - i.top) / 2 };
    if (now) this.shift = { ...this.shiftTo };
    this.applyShift();
  }

  private applyShift() {
    const w = this.host.clientWidth || 1;
    const h = this.host.clientHeight || 1;
    this.camera.setViewOffset(w, h, this.shift.x, this.shift.y, w, h);
    this.invalidate();
  }

  private keyDown = (e: KeyboardEvent) => {
    if (this.opts?.mode !== 'walk' || (e.target as HTMLElement)?.closest?.('input,textarea,select')) return;
    this.keys.add(e.key.toLowerCase());
  };
  private keyUp = (e: KeyboardEvent) => this.keys.delete(e.key.toLowerCase());

  private down = (e: PointerEvent) => {
    if (this.opts?.mode !== 'walk') return;
    let lx = e.clientX;
    let ly = e.clientY;
    const mv = (m: PointerEvent) => {
      this.walkYaw -= (m.clientX - lx) * 0.004;
      this.walkPitch = Math.max(-1.2, Math.min(1.2, this.walkPitch - (m.clientY - ly) * 0.004));
      this.applyWalkLook();
      lx = m.clientX;
      ly = m.clientY;
    };
    const up = () => {
      window.removeEventListener('pointermove', mv);
      window.removeEventListener('pointerup', up);
    };
    window.addEventListener('pointermove', mv);
    window.addEventListener('pointerup', up);
  };

  private ray(x: number, y: number) {
    const r = this.renderer.domElement.getBoundingClientRect();
    this.camera.updateMatrixWorld();
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1), this.camera);
    return ray;
  }

  /** Point du sol du niveau actif sous le pointeur. */
  groundAt(x: number, y: number, p: Project): Pt | null {
    if (!this.opts) return null;
    const l = p.levels.find((e) => e.id === this.opts!.level);
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -(l ? this.levelBase(p, l, this.opts) : 0));
    const hit = this.ray(x, y).ray.intersectPlane(plane, new THREE.Vector3());
    return hit && hit.distanceTo(this.camera.position) < 120 ? { x: hit.x, y: hit.z } : null;
  }

  worldPoint(p: Project, q: Pt, height = 0) {
    const l = this.opts && p.levels.find((e) => e.id === this.opts!.level);
    return new THREE.Vector3(q.x, (l && this.opts ? this.levelBase(p, l, this.opts) : 0) + height, q.y);
  }

  private clearOverlay() {
    this.overlay.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
    this.overlay.clear();
  }

  private overlayMat(type: 'line' | 'fill', color: number, opacity = 1): THREE.Material {
    const key = `${type}|${color}|${opacity}`;
    let m = this.overlayMats.get(key);
    if (!m) {
      const base = { color, opacity, transparent: true, depthTest: false };
      m = type === 'line' ? new THREE.LineBasicMaterial(base) : new THREE.MeshBasicMaterial({ ...base, side: THREE.DoubleSide });
      this.overlayMats.set(key, m);
    }
    return m;
  }

  /** Dessine sélection, survol et poignées par-dessus la maquette. */
  setOverlay(p: Project, shapes: { pts: Pt[]; closed: boolean; tone: string; height: number }[], handles: Pt[]) {
    this.clearOverlay();
    const l = this.opts && p.levels.find((e) => e.id === this.opts!.level);
    const cutAt = l && this.opts ? (this.opts.mode === 'exterior' ? l.height : this.opts.cut * l.height) : 2.5;
    for (const s of shapes) {
      const color = s.tone === 'erase' ? 0xd9483e : s.tone === 'hover' ? 0x6ea2ff : 0x1d5fd8;
      const at = this.worldPoint(p, { x: 0, y: 0 }, Math.min(s.height, cutAt) + 0.02).y;
      const pts = s.pts.map((q) => new THREE.Vector3(q.x, at, q.y));
      const line = new (s.closed ? THREE.LineLoop : THREE.Line)(new THREE.BufferGeometry().setFromPoints(pts), this.overlayMat('line', color));
      line.renderOrder = 30;
      this.overlay.add(line);
      if (s.closed && s.pts.length > 2) {
        const geo = new THREE.BufferGeometry().setFromPoints(pts);
        geo.setIndex(THREE.ShapeUtils.triangulateShape(s.pts.map((q) => new THREE.Vector2(q.x, q.y)), []).flat());
        const fill = new THREE.Mesh(geo, this.overlayMat('fill', color, s.tone === 'hover' ? 0.13 : 0.26));
        fill.renderOrder = 29;
        this.overlay.add(fill);
      }
    }
    const dot = new THREE.SphereGeometry(0.09, 16, 12);
    for (const h of handles) {
      const m = new THREE.Mesh(dot, this.overlayMat('fill', 0x1d5fd8));
      m.position.copy(this.worldPoint(p, h, 0.04));
      m.renderOrder = 31;
      this.overlay.add(m);
    }
    this.invalidate();
  }

  /** Vignette de catalogue : rend une petite scène et renvoie l'image. */
  capture(p: Project, o: SceneOptions, target: [number, number, number], dir: [number, number, number], distance: number): string {
    this.update(p, o);
    const l = Math.hypot(...dir);
    this.controls.target.set(...target);
    this.camera.position.set(target[0] + (dir[0] / l) * distance, target[1] + (dir[1] / l) * distance, target[2] + (dir[2] / l) * distance);
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
    return this.renderer.domElement.toDataURL('image/png');
  }

  /** Vue droite et à l'échelle d'un mur, d'une façade ou d'une coupe : fond transparent, traits des arêtes. */
  elevation(p: Project, o: SceneOptions, v: { origin: Pt; right: Pt; look: Pt; width: number; y0: number; y1: number; front: number; back: number }, ppm: number, style: DrawStyle): string {
    this.update(p, o);
    const root = this.root!;
    root.children[root.children.length - 1].visible = false;
    const old = new Map<THREE.Mesh, THREE.Material | THREE.Material[]>();
    const edges: THREE.LineSegments[] = [];
    const ink = new THREE.LineBasicMaterial({ color: 0x2b2620 });
    const flat = new Map<string, THREE.Material>();
    for (const mesh of [...root.children] as THREE.Mesh[]) {
      if (!mesh.visible || !mesh.geometry) continue;
      const mat = mesh.material as THREE.MeshStandardMaterial;
      {
        const lines = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry, 24), ink);
        lines.frustumCulled = false;
        edges.push(lines);
      }
      if (style === 'color') {
        mat.polygonOffset = !mat.transparent;
        mat.polygonOffsetFactor = mat.polygonOffsetUnits = 1.5;
        continue;
      }
      old.set(mesh, mat);
      const tint = style === 'wash' ? mat.color.clone().lerp(new THREE.Color(0xffffff), 0.55) : new THREE.Color(0xffffff);
      const m = new THREE.MeshBasicMaterial({ color: mat.transparent ? 0xd5e6ec : tint, map: style === 'wash' && !mat.transparent ? mat.map : null, side: mat.side, toneMapped: false, transparent: mat.transparent, opacity: mat.transparent ? 0.55 : 1, polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 1.5 });
      flat.set(mesh.uuid, m);
      mesh.material = m;
    }
    if (edges.length) root.add(...edges);
    const W = Math.min(4096, Math.max(16, Math.round(v.width * ppm)));
    const H = Math.min(4096, Math.max(16, Math.round((v.y1 - v.y0) * ppm)));
    const cam = new THREE.OrthographicCamera(0, v.width, v.y1, v.y0, 0.001, v.front + v.back);
    cam.position.set(v.origin.x - v.look.x * v.front, 0, v.origin.y - v.look.y * v.front);
    cam.up.set(0, 1, 0);
    cam.lookAt(v.origin.x, 0, v.origin.y);
    cam.updateMatrixWorld();
    // Lumière de dessin : devant, en haut à gauche, quelle que soit l'heure choisie.
    const c = this.center;
    const from = new THREE.Vector3(-v.look.x * 1 - v.right.x * 0.45, 0.85, -v.look.y * 1 - v.right.y * 0.45).normalize();
    this.sun.position.copy(c).addScaledVector(from, this.radius * 3 + 12);
    this.sun.color.set(0xffffff);
    this.sun.intensity = 2.7;
    // Les ombres d'une autre pièce tomberaient sur le mur dessiné.
    this.sun.castShadow = false;
    this.scene.environmentIntensity = 1.1;
    const ratio = this.renderer.getPixelRatio();
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(W, H, false);
    this.renderer.render(this.scene, cam);
    const url = this.renderer.domElement.toDataURL('image/png');
    this.renderer.setPixelRatio(ratio);
    this.sun.castShadow = true;
    this.scene.environmentIntensity = 0.42;
    old.forEach((m, mesh) => (mesh.material = m));
    flat.forEach((m) => m.dispose());
    ink.dispose();
    this.resize();
    return url;
  }

  pickAt(x: number, y: number): Ref | null {
    if (!this.root) return null;
    const ray = this.ray(x, y);
    for (const hit of ray.intersectObjects(this.root.children, true)) {
      const owners = hit.object.userData.owners as (string | undefined)[] | undefined;
      const owner = owners && hit.faceIndex != null ? owners[hit.faceIndex] : undefined;
      if (owner) {
        const [kind, id] = owner.split('|');
        return { kind: kind as Ref['kind'], id };
      }
    }
    return null;
  }

  /** Point du plan juste devant la face de mur visée, pour savoir quel côté est cliqué. */
  facePoint(x: number, y: number): Pt | null {
    if (!this.root) return null;
    const hit = this.ray(x, y).intersectObjects(this.root.children, true).find((h) => h.faceIndex != null && (h.object.userData.owners as unknown[] | undefined)?.[h.faceIndex]);
    if (!hit?.face || Math.abs(hit.face.normal.y) > 0.5) return null;
    const owner = (hit.object.userData.owners as string[])[hit.faceIndex!];
    if (!owner.startsWith('wall|')) return null;
    return { x: hit.point.x + hit.face.normal.x * 0.02, y: hit.point.z + hit.face.normal.z * 0.02 };
  }

  private material(key: string): THREE.Material {
    let m = this.mats.get(key);
    if (m) return m;
    const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0, ...o });
    if (key.startsWith('paint:')) m = std({ color: key.slice(6), roughness: 0.62 });
    // Un objet importé peut avoir des faces à l'envers : on dessine les deux côtés.
    else if (key.startsWith('model:')) m = std({ color: key.slice(6), roughness: 0.68, side: THREE.DoubleSide });
    else if (key.startsWith('glow:')) m = new THREE.MeshBasicMaterial({ color: new THREE.Color(key.slice(5)).lerp(new THREE.Color(0xffffff), 0.45) });
    else if (key.startsWith('chip:')) m = std({ color: key.slice(5), roughness: 0.9 });
    else if (key === 'glass') m = new THREE.MeshPhysicalMaterial({ color: 0xbfe3ee, transparent: true, opacity: 0.28, roughness: 0.04, metalness: 0, envMapIntensity: 1.4, side: THREE.DoubleSide, depthWrite: false });
    else if (key === 'water') m = new THREE.MeshPhysicalMaterial({ color: 0x38b6d4, transparent: true, opacity: 0.56, roughness: 0.08, metalness: 0.05, envMapIntensity: 1.5, side: THREE.DoubleSide, depthWrite: false });
    else if (key === 'coping') m = std({ color: 0xe6e0d2, roughness: 0.78 });
    else if (key === 'gate') m = std({ color: 0x363d44, roughness: 0.42, metalness: 0.35 });
    else if (key === 'fence-post') m = std({ color: 0x3a4046, roughness: 0.5, metalness: 0.3 });
    else if (key === 'fence-panel') m = std({ color: 0x4c545c, roughness: 0.58, metalness: 0.18 });
    else if (key === 'cap') m = std({ color: 0x2b3238, roughness: 0.95 });
    else if (key === 'demolish') m = std({ color: 0xd9483e, transparent: true, opacity: 0.72, roughness: 0.7 });
    else if (key === 'new') m = std({ color: 0x4fb48b, roughness: 0.8 });
    else if (key === 'frame') m = std({ color: 0xf5f5f1, roughness: 0.45 });
    else if (key === 'leaf') m = std({ color: 0xece9e1, roughness: 0.55 });
    else if (key === 'entry') m = std({ color: 0x3f5560, roughness: 0.5 });
    else if (key === 'gdoor') m = std({ color: 0x8e969b, roughness: 0.55, metalness: 0.25 });
    else if (key === 'tread') m = std({ color: 0xb98a55, roughness: 0.55 });
    else if (key === 'slab') m = std({ color: 0xc9c7bf });
    else if (key === 'solid') m = std({ color: 0xb5b2a9 });
    else if (key === 'flat') m = std({ color: 0x4a5056, roughness: 0.92 });
    else if (key.startsWith('roof:')) {
      m = std({ map: surfaceTexture('roof'), color: key.slice(5), roughness: 0.82, side: THREE.DoubleSide });
    } else if (key.startsWith('tex:')) {
      const [, id, width] = key.split('@')[0].split(':');
      const x = this.photos.find((e) => e.id === id)!;
      const angle = +(key.split('@')[1] ?? 0);
      const photo = photoTexture(x.src, +width, x.aspect, () => {
        photo.needsUpdate = true;
        this.invalidate();
      });
      photo.rotation = (angle * Math.PI) / 180;
      m = std({ map: photo, roughness: 0.7 });
    } else if (key.includes('@')) {
      const [name, angle] = key.split('@');
      m = std({ map: turned(surfaceTexture(name), +angle), roughness: name === 'oak' || name === 'tile' ? 0.5 : 0.9 });
    } else m = std({ map: surfaceTexture(key), roughness: key === 'metro' || key === 'zellige' ? 0.22 : key === 'pool-tile' ? 0.25 : key === 'oak' || key === 'tile' ? 0.5 : key === 'wood-deck' || key === 'stone' ? 0.65 : 0.9 });
    this.mats.set(key, m);
    return m;
  }

  private clearRoot() {
    if (!this.root) return;
    this.scene.remove(this.root);
    this.root.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
    this.root = null;
  }

  private levelBase(p: Project, l: Level, o: SceneOptions): number {
    if (o.mode === 'level') return 0;
    const i = p.levels.findIndex((x) => x.id === l.id);
    return l.elevation + (o.mode === 'exploded' ? i * 2.1 : 0);
  }

  update(p: Project, o: SceneOptions, resetCamera = false) {
    const modeChanged = this.opts?.mode !== o.mode || (o.mode === 'level' && this.lastLevel !== o.level);
    this.lastLevel = o.level;
    this.opts = o;
    this.photos = p.textures ?? [];
    this.models = p.models ?? [];
    this.clearRoot();
    const m = new Mesher();
    this.labels = [];
    this.collide = [];
    const showAll = o.mode === 'model' || o.mode === 'exploded' || o.mode === 'exterior';
    const levels = showAll ? p.levels : p.levels.filter((l) => l.id === o.level);
    const all: Pt[] = [];
    const previous = this.baked;
    this.baked = new Map();
    const groundLevel = p.levels[0];
    const hasGround = !!groundLevel && levels.some((l) => l.id === groundLevel.id);
    const groundY = groundLevel ? this.levelBase(p, groundLevel, o) : 0;
    const pools = hasGround ? this.buildOutdoors(m, p, o, groundY, all) : [];
    for (const level of levels) this.buildLevel(m, p, level, o, all, previous);
    if (o.mode === 'exterior') this.buildRoofs(m, p, o);
    const group = m.build((k) => this.material(k));
    const b = all.length ? bounds(all) : { minX: 0, minY: 0, maxX: 8, maxY: 6, w: 8, h: 6 };
    const cx = b.minX + b.w / 2;
    const cz = b.minY + b.h / 2;
    const reach = Math.max(b.w, b.h);
    // Maquette posée sur la planche ; le terrain n'apparaît que pour l'extérieur et la visite.
    const outdoors = o.mode === 'exterior' || o.mode === 'walk';
    let groundGeo: THREE.BufferGeometry;
    if (outdoors && ((hasGround && p.plot && p.plot.points.length >= 3) || pools.length > 0)) {
      const span = Math.max(140, reach * 4 + 40);
      const outer = new THREE.Shape();
      outer.absarc(cx, -cz, span, 0, Math.PI * 2);
      const plot = hasGround && p.plot && p.plot.points.length >= 3 ? p.plot.points : null;
      const outside = pools.map((z) => z.points).filter((pts) => !plot || !pts.some((q) => pointInPolygon(q, plot)));
      const cutouts: Pt[][] = plot ? [plot, ...outside] : outside;
      for (const poly of cutouts) {
        if (poly.length < 3) continue;
        const pts2 = poly.map((q) => new THREE.Vector2(q.x, -q.y));
        const area = pts2.reduce((s, v, i) => {
          const w = pts2[(i + 1) % pts2.length];
          return s + (v.x * w.y - w.x * v.y);
        }, 0);
        outer.holes.push(new THREE.Path(area > 0 ? pts2.reverse() : pts2));
      }
      groundGeo = new THREE.ShapeGeometry(outer, 64);
      const gPos = groundGeo.attributes.position;
      const gUv = groundGeo.attributes.uv;
      for (let i = 0; i < gPos.count; i++) gUv.setXY(i, gPos.getX(i), gPos.getY(i));
      groundGeo.rotateX(-Math.PI / 2);
      groundGeo.translate(0, groundY - 0.04, 0);
    } else {
      groundGeo = new THREE.CircleGeometry(outdoors ? 140 : reach * 2 + 6, 64);
      groundGeo.rotateX(-Math.PI / 2);
      groundGeo.translate(cx, -0.04 - (o.mode === 'level' || o.mode === 'walk' ? 0.2 : 0), cz);
    }
    const ground = new THREE.Mesh(
      groundGeo,
      outdoors ? this.material('grass') : (this.shadowOnly ??= new THREE.ShadowMaterial({ opacity: 0.2 })),
    );
    ground.receiveShadow = true;
    // La nuit, les ombres des lampes n'ont rien à dessiner sur la planche de présentation.
    ground.visible = outdoors || !o.night;
    group.add(ground);
    this.root = group;
    this.scene.add(group);
    const top = levels.reduce((h, l) => Math.max(h, this.levelBase(p, l, o) + l.height), 2.5);
    this.center.set(cx, top * 0.42, cz);
    this.radius = Math.hypot(b.w, b.h, top) * 0.5 + 0.5;
    this.size = { x: b.w / 2, y: top, z: b.h / 2 };
    this.clearLamps();
    if (o.night) this.lightNight(p, o, levels);
    else this.placeSun(o, p);
    this.renderer.shadowMap.needsUpdate = true;
    this.controls.enabled = o.mode !== 'walk';
    if (modeChanged) this.aim(true);
    if (resetCamera || modeChanged) this.frame(o, p);
    this.invalidate();
  }

  private clearLamps() {
    for (const l of this.lamps.children) {
      if (l instanceof THREE.PointLight) l.dispose();
      else if (l instanceof THREE.Sprite) l.material.dispose();
      else if (l instanceof THREE.Mesh) l.geometry.dispose();
    }
    this.lamps.clear();
  }

  /** Nuit : une lueur froide pour lire les volumes, et chaque lampe allumée avec ses ombres. */
  private lightNight(p: Project, o: SceneOptions, levels: Level[]) {
    this.sun.castShadow = false;
    this.sun.color.setRGB(0.55, 0.68, 1);
    this.sun.intensity = 0.16;
    this.sun.position.copy(this.center).add(new THREE.Vector3(-0.4, 1, 0.5).multiplyScalar(this.radius * 3));
    this.sun.target.position.copy(this.center);
    this.scene.environmentIntensity = 0.1;
    const lamps = litLamps(p, o.phase, levels.map((l) => l.id), MAX_LAMPS);
    for (const lamp of lamps) {
      const base = this.levelBase(p, p.levels.find((l) => l.id === lamp.level)!, o);
      const light = new THREE.PointLight(lamp.color, lamp.lumens * CANDELA, 14, 2);
      light.position.set(lamp.x, base + lamp.z, lamp.y);
      light.castShadow = true;
      light.shadow.mapSize.set(512, 512);
      light.shadow.camera.near = 0.04;
      light.shadow.bias = -0.002;
      light.shadow.normalBias = 0.03;
      light.shadow.radius = 4;
      this.lamps.add(light);
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: (this.halo ??= haloTexture()), color: lamp.color, blending: THREE.AdditiveBlending, transparent: true, opacity: 0.5, depthWrite: false }));
      halo.position.copy(light.position);
      halo.scale.setScalar(Math.min(1.1, 0.35 + lamp.lumens / 3000));
      halo.raycast = () => {};
      this.lamps.add(halo);
    }
    if (!lamps.length || o.mode === 'exterior' || o.mode === 'walk') return;
    // Murs coupés pour voir dedans : leur partie haute retient quand même la lumière dans la pièce.
    const m = new Mesher();
    const full = { ...o, mode: 'walk' as const, shut: false };
    const collide = this.collide;
    this.collide = [];
    for (const l of levels) {
      const walls = p.walls.filter((w) => w.level === l.id && visibleIn(w.status, o.phase));
      for (const w of walls) this.buildWall(m, p, w, walls, [], l, this.levelBase(p, l, o), 99, { x: 0, y: 0 }, full);
    }
    this.collide = collide;
    for (const mesh of [...m.build((k) => this.material(k)).children] as THREE.Mesh[]) {
      if (!mesh.castShadow) {
        mesh.geometry.dispose();
        continue;
      }
      mesh.material = this.hidden;
      mesh.receiveShadow = false;
      this.lamps.add(mesh);
    }
  }

  private placeSun(o: SceneOptions, p: Project) {
    this.sun.castShadow = true;
    this.scene.environmentIntensity = 0.42;
    const { dir: ground, altitude } = sunAt(p, o.season, o.hour);
    const alt = Math.max(0.09, (altitude * Math.PI) / 180);
    const r = this.radius * 3 + 12;
    const dir = new THREE.Vector3(ground.x * Math.cos(alt), Math.sin(alt), ground.y * Math.cos(alt));
    this.sun.position.copy(this.center).addScaledVector(dir, r);
    this.sun.target.position.copy(this.center);
    // Lumière dorée au ras de l'horizon, plus blanche dès que le soleil monte.
    const warm = Math.min(1, alt / 0.9);
    this.sun.color.setRGB(1, 0.86 + warm * 0.1, 0.72 + warm * 0.2);
    this.sun.intensity = 2.3 + warm * 1.1;
    const c = this.sun.shadow.camera;
    const s = this.radius + 5;
    c.left = -s;
    c.right = s;
    c.top = s;
    c.bottom = -s;
    c.near = 1;
    c.far = r * 2;
    c.updateProjectionMatrix();
  }

  private frame(o: SceneOptions, p: Project) {
    const c = this.center;
    // Angles de la zone libre, une fois les panneaux flottants retirés.
    const half = Math.tan((this.camera.fov * Math.PI) / 360);
    const w = this.host.clientWidth || 1;
    const h = this.host.clientHeight || 1;
    const vf = Math.atan(half * Math.max(0.35, (h - this.inset.top - this.inset.bottom) / h));
    const hf = Math.atan(half * this.camera.aspect * Math.max(0.35, (w - this.inset.left - this.inset.right) / w));
    this.controls.target.copy(c);
    const set = (x: number, y: number, z: number) => {
      // Recule juste assez pour que chaque coin de la maquette tienne dans la zone libre.
      const dir = new THREE.Vector3(x, y, z).normalize();
      const right = new THREE.Vector3(0, 1, 0).cross(dir).normalize();
      const up = dir.clone().cross(right);
      const { x: sx, y: sy, z: sz } = this.size;
      let dist = 3;
      for (const cx of [-sx, sx]) for (const cy of [-c.y, sy - c.y]) for (const cz of [-sz, sz]) {
        const q = new THREE.Vector3(cx, cy, cz);
        dist = Math.max(dist, q.dot(dir) + Math.max(Math.abs(q.dot(right)) / Math.tan(hf), Math.abs(q.dot(up)) / Math.tan(vf)));
      }
      this.camera.position.copy(c).addScaledVector(dir, dist * 1.05);
    };
    if (o.mode === 'top') set(0, 1, 0.001);
    else if (o.mode === 'level') set(0.5, 0.72, 0.62);
    else if (o.mode === 'exterior') set(0.58, p.plot ? 0.55 : 0.24, 0.82);
    else if (o.mode === 'exploded') set(0.42, 0.52, 0.85);
    else if (o.mode === 'model') set(0.42, 0.62, 0.78);
    else if (o.mode === 'walk') {
      const room = p.rooms.find((x) => x.level === o.level && visibleIn(x.status, o.phase));
      const q = room ? centroid(room.points) : { x: c.x, y: c.z };
      const level = p.levels.find((l) => l.id === o.level);
      this.camera.position.set(q.x, (level?.elevation ?? 0) + EYE, q.y);
      // Regard vers le coin le plus éloigné : jamais le nez contre un mur.
      const far = room?.points.reduce((a, b) => (dist(b, q) > dist(a, q) ? b : a));
      this.walkYaw = far ? Math.atan2(q.x - far.x, q.y - far.y) : Math.PI;
      this.walkPitch = -0.05;
      this.applyWalkLook();
      return;
    }
    this.controls.update();
  }

  private applyWalkLook() {
    const e = new THREE.Euler(this.walkPitch, this.walkYaw, 0, 'YXZ');
    this.camera.quaternion.setFromEuler(e);
    this.invalidate();
  }

  private buildLevel(m: Mesher, p: Project, l: Level, o: SceneOptions, all: Pt[], previous: Map<string, Baked>) {
    const base = this.levelBase(p, l, o);
    const walls = p.walls.filter((w) => w.level === l.id && visibleIn(w.status, o.phase));
    const pts = walls.flatMap((w) => [w.a, w.b]);
    all.push(...pts);
    const c = pts.length ? centroid(pts.length > 2 ? [{ x: bounds(pts).minX, y: bounds(pts).minY }, { x: bounds(pts).maxX, y: bounds(pts).minY }, { x: bounds(pts).maxX, y: bounds(pts).maxY }, { x: bounds(pts).minX, y: bounds(pts).maxY }] : pts) : { x: 0, y: 0 };
    const limit = o.mode === 'exterior' || o.mode === 'walk' ? 99 : o.cut * l.height;
    const without = (points: Pt[], holes: Pt[][]) => holes.reduce((parts, h) => parts.flatMap((x) => subtractConvex(x, h)), [points]);
    const wells = wellsOf(p, l.id, o.phase).map(stairRect);
    const above = p.levels[p.levels.indexOf(l) + 1];
    const upWells = above ? wellsOf(p, above.id, o.phase).map(stairRect) : [];
    const roofWindows = p.items.filter((it) => it.kind === ROOF_WINDOW && it.level === l.id && visibleIn(it.status, o.phase) && roofWindow(p, it));
    for (const r of p.rooms) {
      if (r.level !== l.id || !visibleIn(r.status, o.phase) || (o.phase === 'site' && r.status === 'demolish')) continue;
      m.owner = `room|${r.id}`;
      const photo = r.floorTexture && p.textures?.find((x) => x.id === r.floorTexture);
      const turn = r.floorAngle ? `@${r.floorAngle}` : '';
      const key = o.tint ? `chip:${r.color}` : (photo ? `tex:${photo.id}:${photo.width}` : (FLOOR_KEYS[r.material] ?? 'oak')) + turn;
      for (const part of without(r.points, wells)) m.prism(part, base - l.slab, base, key, 'slab', 'slab');
      if (o.mode === 'walk') {
        for (const pan of ceilingPans(p, r, Math.min(l.height, r.ceiling ?? l.height))) {
          const f = lift(pan.plane, base);
          const flat = !f.a && !f.b;
          for (const part of without(pan.points, flat ? upWells : roofWindows.map((it) => roofWindow(p, it)!.points))) {
            m.slope('plaster', part, f, false);
            m.slope('plaster', part, lift(f, 0.02));
          }
        }
      }
      const q = centroid(r.points);
      this.labels.push({ id: r.id, text: r.name, kind: 'room', pos: new THREE.Vector3(q.x, base + 0.05, q.y) });
    }
    const rooms = p.rooms.filter((r) => r.level === l.id && visibleIn(r.status, o.phase) && !(o.phase === 'site' && r.status === 'demolish'));
    for (const w of walls) this.buildWall(m, p, w, walls, rooms, l, base, limit, c, o);
    for (const s of p.stairs) {
      if (s.level === l.id && s.view !== '2d' && visibleIn(s.status, o.phase)) this.buildStair(m, s, base, l);
    }
    for (const s of openWells(p, l.id, o.phase)) {
      m.owner = undefined;
      for (const e of wellRails(p, l.id, o.phase, s)) {
        this.buildRail(m, e.a, e.b, base);
        if (o.mode === 'walk') this.collide.push(e);
      }
    }
    for (const it of p.items) {
      if (it.level !== l.id || !visibleIn(it.status, o.phase)) continue;
      if (roofWindows.includes(it)) {
        // Vue de l'extérieur, elle se dessine avec le toit ; en visite, dans le rampant.
        const under = o.mode === 'walk' && p.rooms.find((r) => r.level === l.id && pointInPolygon(it, r.points));
        if (under && ceilingPans(p, under, l.height).some((x) => (x.plane.a || x.plane.b) && pointInPolygon(it, x.points))) this.buildRoofWindow(m, p, it, base);
        continue;
      }
      const elec = isElectrical(it.kind);
      if (elec ? o.electrical === false : !o.furniture) continue;
      if (catalogEntry(it.kind).mount === 'ceiling' && limit < l.height - 0.1) continue;
      m.add(this.bakeItem(it, base, previous));
    }
    m.owner = undefined;
  }

  private bakeItem(it: Item, base: number, previous: Map<string, Baked>): Baked {
    const lit = this.opts?.night && isLit(it) ? `glow:${TONES[toneOf(it)].color}` : '';
    const key = [it.id, it.kind, it.x, it.y, it.w, it.d, it.h, it.elevation, it.rotation, it.color, it.model, base, lit].join('|');
    let baked = previous.get(key);
    if (!baked) {
      const model = it.model && this.models.find((x) => x.id === it.model);
      if (model) baked = bakeModel(model, it, base, `item|${it.id}`);
      else {
        const solo = new Mesher();
        buildItem(solo, it, base);
        baked = solo.bake(`item|${it.id}`);
        if (lit) for (const c of baked) if (DIFFUSERS.has(c.key)) c.key = lit;
      }
    }
    this.baked.set(key, baked);
    return baked;
  }

  private polyInside(inner: Pt[], outer: Pt[]): boolean {
    return inner.length >= 3 && outer.length >= 3 && inner.every((pt) => pointInPolygon(pt, outer));
  }

  private offsetPolygon(pts: Pt[], d: number): Pt[] {
    if (pts.length < 3) return pts;
    const sgn = signedArea(pts) >= 0 ? 1 : -1;
    const lines = pts.map((a, i) => {
      const b = pts[(i + 1) % pts.length];
      const e = wallDir({ a, b });
      const nm = { x: e.y * sgn, y: -e.x * sgn };
      return { a: add(a, mul(nm, d)), b: add(b, mul(nm, d)) };
    });
    return lines.map((l, i) => {
      const prev = lines[(i - 1 + lines.length) % lines.length];
      const r = { x: prev.b.x - prev.a.x, y: prev.b.y - prev.a.y };
      const s = { x: l.b.x - l.a.x, y: l.b.y - l.a.y };
      const denom = r.x * s.y - r.y * s.x;
      if (Math.abs(denom) < 1e-6) return l.a;
      const t = ((l.a.x - prev.a.x) * s.y - (l.a.y - prev.a.y) * s.x) / denom;
      return add(prev.a, mul(r, t));
    });
  }

  private buildOutdoors(m: Mesher, p: Project, o: SceneOptions, groundY: number, all: Pt[]): OutdoorZone[] {
    const visibleZones = (p.zones ?? []).filter((z) => visibleIn(z.status, o.phase) && !(o.phase === 'site' && z.status === 'demolish'));
    const pools = visibleZones.filter((z) => z.surface === 'water' && z.points.length >= 3);
    const otherZones = visibleZones.filter((z) => z.surface !== 'water' && z.points.length >= 3);

    if (p.plot && p.plot.points.length >= 3) {
      m.owner = 'plot|plot';
      all.push(...p.plot.points);
      const holes = pools.filter((z) => this.polyInside(z.points, p.plot!.points)).map((z) => z.points);
      m.prism(p.plot.points, groundY - 0.22, groundY - 0.02, p.plot.surface, 'solid', 'solid', holes);
      // Fine bordure de limite cadastrale
      const pts = p.plot.points;
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i];
        const b = pts[(i + 1) % pts.length];
        const len = dist(a, b);
        if (len > 0.05) m.box(a, groundY - 0.02, wallDir({ a, b }), 0, len, 0, 0.022, -0.025, 0.025, 'solid');
      }
    }

    for (const z of otherZones) {
      m.owner = `zone|${z.id}`;
      all.push(...z.points);
      const holes = pools.filter((pool) => this.polyInside(pool.points, z.points)).map((pool) => pool.points);
      const key = o.phase === 'site' && z.status === 'demolish' ? 'demolish' : z.surface;
      m.prism(z.points, groundY - 0.02, groundY + (z.elevation ?? 0.02), key, 'solid', null, holes);
    }

    for (const z of pools) {
      m.owner = `zone|${z.id}`;
      all.push(...z.points);
      const depth = z.depth ?? 1.5;
      const outer = this.offsetPolygon(z.points, 0.3);
      m.prism(outer, groundY - 0.03, groundY + 0.045, 'coping', 'coping', null, [z.points]);
      m.prism(z.points, groundY - depth - 0.1, groundY - depth, 'pool-tile', 'solid', 'solid');
      // Parois intérieures du bassin orientées vers l'intérieur
      const pts = signedArea(z.points) > 0 ? z.points : [...z.points].reverse();
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i];
        const b = pts[(i + 1) % pts.length];
        const l = dist(a, b);
        m.quad('pool-tile', [b.x, groundY - depth, b.y], [b.x, groundY + 0.02, b.y], [a.x, groundY + 0.02, a.y], [a.x, groundY - depth, a.y], [[0, 0], [0, depth], [l, depth], [l, 0]]);
      }
      // Marches immergées sur un côté court (si rectangle/quadrilatère)
      if (pts.length === 4) {
        const e = wallDir({ a: pts[0], b: pts[1] });
        const nm = wallNormal({ a: pts[0], b: pts[1] });
        const len01 = dist(pts[0], pts[1]);
        const len12 = dist(pts[1], pts[2]);
        const side = (pts[2].x - pts[0].x) * nm.x + (pts[2].y - pts[0].y) * nm.y >= 0 ? 1 : -1;
        const stepW = Math.min(len12 - 0.1, Math.max(0.8, len12));
        const origin = add(pts[0], mul(nm, side * 0.05));
        for (let s = 0; s < 4; s++) {
          const x0 = 0.02 + s * 0.28;
          const x1 = Math.min(len01 - 0.2, x0 + 0.28);
          const yTop = groundY - 0.22 - s * 0.25;
          if (yTop <= groundY - depth + 0.05 || x1 <= x0) continue;
          const z0 = side > 0 ? 0 : -stepW + 0.1;
          const z1 = side > 0 ? stepW - 0.1 : 0;
          m.box(origin, groundY - depth, e, x0, x1, 0, yTop - (groundY - depth), z0, z1, 'pool-tile');
        }
      }
      // Surface d'eau translucide
      m.prism(z.points, groundY - 0.09, groundY - 0.08, 'water', null, null);
    }

    m.owner = undefined;
    return pools;
  }

  private buildWall(m: Mesher, p: Project, w: Wall, walls: Wall[], rooms: Room[], l: Level, base: number, limit: number, c: Pt, o: SceneOptions) {
    const len = wallLength(w);
    if (len < 0.01) return;
    const isExtWall = isOutdoorWall(w.kind);
    // Les murs de façade montent jusqu'au niveau supérieur : pas de jour au droit des dalles.
    const next = p.levels[p.levels.findIndex((x) => x.id === l.id) + 1];
    const facade = !isExtWall && !w.height && (w.kind === 'exterior' || w.kind === 'party') && o.mode === 'exterior';
    const roof = isExtWall ? undefined : roofOver(p, l.id, [w.a, w.b]);
    const top = w.height ?? l.height;
    // Sous un toit, la façade monte jusqu'aux pans : pignons compris.
    const gable = roof && o.mode === 'exterior' && (w.kind === 'exterior' || w.kind === 'party') && roofBase(p, roof) <= top + 0.3;
    const full = gable ? roofBase(p, roof) + roof.rise : top + (facade && next ? next.slab : 0);
    const H = Math.min(full, limit);
    m.clip = roof && (gable || roofBase(p, roof) < top) ? roofPlanes(p, roof).map((f) => lift(f, base + (o.mode === 'walk' ? 0.01 : -0.03))) : null;
    const d = wallDir(w);
    const n = wallNormal(w);
    const t = w.thickness / 2;
    const mid = add(w.a, mul(d, len / 2));
    const outward = (mid.x - c.x) * n.x + (mid.y - c.y) * n.y >= 0;
    const outer = w.kind === 'party' ? 'party' : 'facade';
    let inner = 'plaster';
    let outside = w.kind === 'exterior' || w.kind === 'party' || w.kind === 'low-wall' ? outer : 'plaster';
    if (o.phase === 'site' && w.status === 'new') inner = outside = 'new';
    if (o.phase === 'site' && w.status === 'demolish') inner = outside = 'demolish';
    const faces: Faces = { front: outward ? outside : inner, back: outward ? inner : outside, top: H < full - 1e-3 ? 'cap' : inner, ends: inner, bottom: undefined };
    // Au chantier, la couleur de l'état passe avant celle des finitions.
    const marked = o.phase === 'site' && w.status !== 'existing';
    const face = (side: 1 | -1) => (marked || isExtWall ? null : wallParts(w, side, rooms));
    const skin = { front: face(1), back: face(-1) };
    m.owner = `wall|${w.id}`;
    const ops = wallOpenings(p, w.id, o.phase);
    const spans = solidSpans(len, ops);
    const extA = endExtension(w.a, w, walls);
    const extB = endExtension(w.b, w, walls);
    if (w.kind === 'low-wall') {
      const wallMat = o.phase === 'site' && w.status === 'demolish' ? 'demolish' : o.phase === 'site' && w.status === 'new' ? 'new' : 'facade';
      const capH = Math.min(0.06, H);
      for (const [from, to] of spans) {
        const s0 = from < 1e-3 ? -extA : from;
        const s1 = to > len - 1e-3 ? len + extB : to;
        m.box(w.a, base, d, s0, s1, 0, Math.max(0.05, H - capH), -t, t, wallMat);
        if (H > capH) m.box(w.a, base, d, s0, s1, H - capH, H, -t - 0.025, t + 0.025, 'coping');
      }
    } else if (w.kind === 'fence') {
      const panelMat = o.phase === 'site' && w.status === 'demolish' ? 'demolish' : 'fence-panel';
      for (const [from, to] of spans) {
        const spanLen = to - from;
        const count = Math.max(1, Math.round(spanLen / 2));
        for (let k = 0; k <= count; k++) {
          const px = from + (spanLen * k) / count;
          m.box(w.a, base, d, px - 0.035, px + 0.035, 0, H, -0.035, 0.035, 'fence-post');
        }
        if (H > 0.12) m.box(w.a, base, d, from, to, 0.06, H - 0.04, -0.015, 0.015, panelMat);
      }
    } else if (w.kind === 'hedge') {
      const hedgeMat = o.phase === 'site' && w.status === 'demolish' ? 'demolish' : 'hedge';
      for (const [from, to] of spans) {
        const s0 = from < 1e-3 ? -extA : from;
        const s1 = to > len - 1e-3 ? len + extB : to;
        const bodyTop = Math.max(0.05, H - 0.12);
        m.box(w.a, base, d, s0, s1, 0.03, bodyTop, -t, t, hedgeMat);
        if (H > 0.16) m.box(w.a, base, d, s0, s1, bodyTop, H, Math.min(-0.04, -t + 0.05), Math.max(0.04, t - 0.05), hedgeMat);
      }
    } else {
      for (const [from, to] of spans) {
        this.wallBox(m, p, w, base, d, from < 1e-3 ? -extA : from, to > len - 1e-3 ? len + extB : to, 0, H, t, faces, skin);
      }
    }
    for (const op of ops) this.buildOpening(m, w, op, base, H, limit, faces, skin, d, n, t, o, p);
    if (m.clip) {
      m.owner = `wall|${w.id}`;
      const at = (x: number, z: number) => add(add(w.a, mul(d, x)), mul(n, z));
      const foot = [at(-extA, -t), at(len + extB, -t), at(len + extB, t), at(-extA, t)];
      for (const pan of splitByPlanes(foot, [...m.clip, { a: 0, b: 0, c: base + H }])) if (pan.plane.a || pan.plane.b) m.slope(faces.top!, pan.points, pan.plane);
      m.clip = null;
    }
    if (o.mode === 'walk') {
      let last = 0;
      for (const [from, to] of spans) {
        if (to > last) this.collide.push({ a: add(w.a, mul(d, from)), b: add(w.a, mul(d, to)) });
        last = to;
      }
      for (const op of ops) if (isGlazedKind(op.kind) && op.sill > 0.3) this.collide.push({ a: add(w.a, mul(d, op.offset - op.width / 2)), b: add(w.a, mul(d, op.offset + op.width / 2)) });
    }
  }

  /** Clé de matériau d'un revêtement ; un motif supprimé redevient de l'enduit. */
  private coverKey(p: Project, key: string | undefined, fallback: string): string {
    if (!key) return fallback;
    if (!key.startsWith('tex:')) return key;
    const x = textureOf(p, key);
    return x ? `tex:${x.id}:${x.width}` : fallback;
  }

  /** Morceau de mur dont chaque face porte les revêtements des pièces qui la touchent. */
  private wallBox(m: Mesher, p: Project, w: Wall, base: number, d: Pt, x0: number, x1: number, y0: number, y1: number, t: number, f: Faces, skin: Skin) {
    m.box(w.a, base, d, x0, x1, y0, y1, -t, t, { ...f, front: skin.front ? undefined : f.front, back: skin.back ? undefined : f.back });
    for (const side of ['front', 'back'] as const) {
      const parts = skin[side];
      parts?.forEach((part, i) => {
        // Le premier et le dernier morceau couvrent aussi l'angle fermé avec le mur voisin.
        const a = i ? Math.max(x0, part.from) : x0;
        const b = i < parts.length - 1 ? Math.min(x1, part.to) : x1;
        const rest = this.coverKey(p, part.rest, part.room ? 'plaster' : f[side]!);
        const c: WallCover | undefined = part.cover;
        const lo = c ? Math.min(y1, Math.max(y0, c.bottom ?? y0)) : y0;
        const hi = c ? Math.max(lo, Math.min(y1, c.top ?? y1)) : y0;
        m.box(w.a, base, d, a, b, y0, lo, -t, t, { [side]: rest });
        if (c) m.box(w.a, base, d, a, b, lo, hi, -t, t, { [side]: this.coverKey(p, c.key, rest) });
        m.box(w.a, base, d, a, b, hi, y1, -t, t, { [side]: rest });
      });
    }
  }

  private buildOpening(m: Mesher, w: Wall, o: Opening, base: number, H: number, limit: number, f: Faces, skin: Skin, d: Pt, n: Pt, t: number, s: SceneOptions, p: Project) {
    const x0 = o.offset - o.width / 2;
    const x1 = o.offset + o.width / 2;
    if (isGateKind(o.kind)) {
      const gateH = Math.min(o.height, s.mode === 'exterior' || s.mode === 'walk' ? 99 : limit);
      m.owner = `opening|${o.id}`;
      // Piliers maçonnés + chapeaux
      for (const px of [x0 - 0.14, x1 + 0.14]) {
        m.box(w.a, base, d, px - 0.14, px + 0.14, 0, gateH + 0.08, -0.14, 0.14, 'facade');
        m.box(w.a, base, d, px - 0.16, px + 0.16, gateH + 0.08, gateH + 0.14, -0.16, 0.16, 'coping');
      }
      const side = o.flip ? -1 : 1;
      if (o.kind === 'sliding-gate') {
        m.box(w.a, base, d, x0, x1, 0, 0.03, -0.02, 0.02, 'fence-post');
        const shift = o.width * 0.25;
        m.box(w.a, base, d, x0 + shift, x1 + shift, 0.06, gateH, -0.025, 0.025, 'gate');
      } else if (o.kind === 'gate') {
        const lw = o.width / 2 - 0.01;
        for (const [hingeX, dirSign] of [[x0, 1], [x1, -1]] as [number, number][]) {
          const hinge = add(w.a, mul(d, hingeX));
          const rot = rotatePoint(dirSign > 0 ? d : mul(d, -1), { x: 0, y: 0 }, dirSign * side * 22);
          m.box(hinge, base, rot, 0, lw, 0.06, gateH, -0.025, 0.025, 'gate');
        }
      } else {
        const left = !o.hinge;
        const hinge = add(w.a, mul(d, left ? x0 : x1));
        const rot = rotatePoint(left ? d : mul(d, -1), { x: 0, y: 0 }, (left ? 1 : -1) * side * 30);
        m.box(hinge, base, rot, 0, o.width - 0.02, 0.06, gateH, -0.025, 0.025, 'gate');
      }
      return;
    }
    const top = Math.min(o.sill + o.height, H);
    m.owner = `wall|${w.id}`;
    this.wallBox(m, p, w, base, d, x0, x1, 0, Math.min(o.sill, H), t, { ...f, ends: undefined, top: 'frame' }, skin);
    if (top < H) this.wallBox(m, p, w, base, d, x0, x1, top, H, t, { ...f, ends: undefined, bottom: 'plaster' }, skin);
    if (o.sill >= H) return;
    m.owner = `opening|${o.id}`;
    const y0 = o.sill;
    const bar = 0.05;
    if (isGlazedKind(o.kind)) {
      m.box(w.a, base, d, x0, x0 + bar, y0, top, -0.04, 0.04, 'frame');
      m.box(w.a, base, d, x1 - bar, x1, y0, top, -0.04, 0.04, 'frame');
      m.box(w.a, base, d, x0, x1, y0, y0 + bar, -0.04, 0.04, 'frame');
      if (top >= o.sill + o.height - 1e-3) m.box(w.a, base, d, x0, x1, top - bar, top, -0.04, 0.04, 'frame');
      const parts =
        o.kind === 'bay-window'
          ? o.width > 2.4
            ? 3
            : 2
          : o.kind === 'french-window'
            ? o.width > 1.1
              ? 2
              : 1
            : o.width > 1.0
              ? 2
              : 1;
      for (let i = 1; i < parts; i++) m.box(w.a, base, d, x0 + (i * o.width) / parts - 0.025, x0 + (i * o.width) / parts + 0.025, y0, top, -0.035, 0.035, 'frame');
      m.box(w.a, base, d, x0 + bar, x1 - bar, y0 + bar, top - bar * 0.5, -0.006, 0.006, { front: 'glass', back: 'glass' });
      if (o.tag) this.labels.push({ id: o.id, text: o.tag, kind: o.tag === '?' ? 'flag' : 'tag', pos: new THREE.Vector3(w.a.x + d.x * o.offset, base + Math.min(top, y0 + 1), w.a.y + d.y * o.offset) });
      return;
    }
    if (o.kind === 'passage') return;
    if (o.kind === 'garage-door') {
      if (top >= o.height) m.box(w.a, base, d, x0, x1, 0, top, -0.03, 0.03, 'gdoor');
      return;
    }
    if (o.kind === 'entry-door') {
      m.box(w.a, base, d, x0, x1, 0, top, -0.03, 0.03, 'entry');
      m.box(w.a, base, d, o.offset - 0.07, o.offset + 0.07, 0.3, Math.max(0.4, top - 0.25), -0.034, 0.034, 'glass');
      return;
    }
    // Vantail entrouvert : donne la profondeur sans masquer le passage.
    if (top < 1.2 && s.mode !== 'walk') return;
    const side = o.flip ? -1 : 1;
    const leaves = o.kind === 'double-door' ? 2 : 1;
    const lw = o.width / leaves;
    for (let i = 0; i < leaves; i++) {
      const left = i === 0 ? !o.hinge : false;
      const hinge = add(add(w.a, mul(d, left ? x0 : x1)), mul(n, s.shut ? 0 : side * t));
      const rot = rotatePoint(left ? d : mul(d, -1), { x: 0, y: 0 }, (left ? 1 : -1) * side * (s.shut ? 0 : 62));
      m.box(hinge, base, rot, 0, lw, 0.01, Math.min(top, o.height), -0.018, 0.018, 'leaf');
      if (s.shut && top > 1.1) m.box(hinge, base, rot, lw - 0.19, lw - 0.06, 1.03, 1.05, -0.06, 0.06, 'entry');
    }
  }

  private buildStair(m: Mesher, s: Stair, base: number, l: Level) {
    m.owner = `stair|${s.id}`;
    const rise = (l.height + l.slab) / s.steps;
    const c = { x: s.x, y: s.y };
    const world = (p: Pt) => rotatePoint({ x: s.x + p.x, y: s.y + p.y }, c, s.rotation);
    const x = -s.w / 2;
    const y = -s.d / 2;
    const flip = s.flip ? -1 : 1;
    const step = (i: number, pts: Pt[]) => {
      const top = (i + 1) * rise;
      m.prism(pts.map(world), base + Math.max(0, top - 0.24), base + top, 'tread', 'tread', 'tread');
    };
    const rect = (x0: number, x1: number, z0: number, z1: number): Pt[] => [{ x: x0, y: z0 }, { x: x1, y: z0 }, { x: x1, y: z1 }, { x: x0, y: z1 }];
    if (s.shape === 'straight') {
      for (let i = 0; i < s.steps; i++) step(i, rect(x + (i * s.w) / s.steps, x + ((i + 1) * s.w) / s.steps, y, -y));
      return;
    }
    if (s.shape === 'quarter') {
      const run = s.w - s.d;
      const n = Math.max(2, s.steps - 4);
      for (let i = 0; i < n; i++) step(i, rect(x + (run * i) / n, x + (run * (i + 1)) / n, y, -y));
      const cx = x + run;
      const cz = flip * -y;
      for (let i = 0; i < 4; i++) {
        const a0 = (Math.PI / 2) * (i / 4);
        const a1 = (Math.PI / 2) * ((i + 1) / 4);
        const ray = (a: number) => {
          const r = s.d / Math.max(Math.cos(a), Math.sin(a));
          return { x: cx + Math.sin(a) * r, y: cz - flip * Math.cos(a) * r };
        };
        const corner = a0 < Math.PI / 4 && a1 > Math.PI / 4 ? [{ x: cx + s.d, y: cz - flip * s.d }] : [];
        step(n + i, [{ x: cx, y: cz }, ray(a0), ...corner, ray(a1)]);
      }
      return;
    }
    const lane = s.d / 2;
    const run = s.w - lane;
    const per = Math.max(2, Math.floor((s.steps - 3) / 2));
    const firstZ = flip > 0 ? [0, -y] : [y, 0];
    const lastZ = flip > 0 ? [y, 0] : [0, -y];
    for (let i = 0; i < per; i++) step(i, rect(x + (run * i) / per, x + (run * (i + 1)) / per, firstZ[0], firstZ[1]));
    const cx = x + run;
    const turn = s.steps - 2 * per;
    for (let i = 0; i < turn; i++) {
      const sweep = (a: number) => (flip > 0 ? Math.PI / 2 - (Math.PI * a) / turn : -Math.PI / 2 + (Math.PI * a) / turn);
      const pts: Pt[] = [{ x: cx, y: 0 }];
      for (let k = 0; k <= 4; k++) {
        const a = sweep(i + k / 4);
        const r = Math.min(lane / Math.max(Math.abs(Math.cos(a)), 1e-3), (s.d / 2) / Math.max(Math.abs(Math.sin(a)), 1e-3));
        pts.push({ x: cx + Math.cos(a) * r, y: Math.sin(a) * r });
      }
      step(per + i, pts);
    }
    for (let i = 0; i < per; i++) step(per + turn + i, rect(x + run - (run * (i + 1)) / per, x + run - (run * i) / per, lastZ[0], lastZ[1]));
  }

  private buildRoofs(m: Mesher, p: Project, o: SceneOptions) {
    for (const r of p.roofs) {
      const l = p.levels.find((x) => x.id === r.level);
      if (!l) continue;
      m.owner = undefined;
      const base = this.levelBase(p, l, o);
      const outline = roofRect(r);
      if (r.kind === 'flat') {
        m.prism(outline, base + roofBase(p, r), base + roofBase(p, r) + (r.rise || 0.18), 'flat', 'flat', 'flat');
        continue;
      }
      const windows = p.items.filter((it) => it.kind === ROOF_WINDOW && it.level === l.id && visibleIn(it.status, o.phase) && roofWindow(p, it)?.roof === r);
      const holes = windows.map((it) => roofWindow(p, it)!.points);
      const pans = roofPans(p, r).map((x) => ({ ...x, plane: lift(x.plane, base) }));
      for (const pan of pans) {
        for (const part of holes.reduce((parts, h) => parts.flatMap((x) => subtractConvex(x, h)), [pan.points])) m.slope(`roof:${r.color}`, part, pan.plane);
        // Bandeau de rive, seulement sur le tour du toit.
        pan.points.forEach((a, i) => {
          const b = pan.points[(i + 1) % pan.points.length];
          const edge = outline.some((q, j) => {
            const e = { a: q, b: outline[(j + 1) % 4] };
            return projectOnWall(e, a).distance < 1e-3 && projectOnWall(e, b).distance < 1e-3;
          });
          if (!edge) return;
          const at = (q: Pt, y: number): [number, number, number] => [q.x, planeAt(pan.plane, q) + y, q.y];
          const len = dist(a, b);
          m.quad('frame', at(a, -0.16), at(a, 0), at(b, 0), at(b, -0.16), [[0, 0], [0, 0.16], [len, 0.16], [len, 0]]);
        });
      }
      for (const it of windows) this.buildRoofWindow(m, p, it, base);
      m.owner = undefined;
      this.closeGables(m, p, r, l, base, o);
    }
    m.owner = undefined;
  }

  /** Ferme sous le toit les côtés qu'aucun mur de façade ne monte jusqu'aux pans. */
  private closeGables(m: Mesher, p: Project, r: Roof, l: Level, base: number, o: SceneOptions) {
    const walls = p.walls.filter((w) => w.level === l.id && (w.kind === 'exterior' || w.kind === 'party') && visibleIn(w.status, o.phase) && roofOver(p, l.id, [w.a, w.b]) === r);
    const rect = roofRect(r, 0);
    m.clip = roofPlanes(p, r).map((f) => lift(f, base - 0.03));
    rect.forEach((a, i) => {
      const b = rect[(i + 1) % 4];
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      if (walls.some((w) => projectOnWall(w, mid).distance < 0.35)) return;
      const [y0, y1] = [base + roofBase(p, r), base + roofBase(p, r) + r.rise];
      const len = dist(a, b);
      m.quad('facade', [a.x, y0, a.y], [a.x, y1, a.y], [b.x, y1, b.y], [b.x, y0, b.y], [[0, y0], [0, y1], [len, y1], [len, y0]]);
    });
    m.clip = null;
  }

  /** Cadre, embrasure et vitrage dans l'épaisseur du toit. */
  private buildRoofWindow(m: Mesher, p: Project, it: Item, base: number) {
    const at = roofWindow(p, it);
    if (!at) return;
    m.owner = `item|${it.id}`;
    const f = lift(at.plane, base);
    const frame = `paint:${it.color ?? '#3b4148'}`;
    const outer = roofWindow(p, it, 0.05)!.points;
    const inner = roofWindow(p, it, -0.06)!.points;
    for (const part of subtractConvex(outer, inner)) {
      m.slope(frame, part, lift(f, 0.08));
      m.slope('frame', part, lift(f, -0.01), false);
    }
    m.skirt(frame, outer, f, -0.01, 0.08);
    m.skirt('frame', inner, f, -0.01, 0.08, false);
    m.slope('glass', inner, lift(f, 0.05));
  }

  /** Garde-corps : lisse, traverse basse, poteaux et barreaux. */
  private buildRail(m: Mesher, a: Pt, b: Pt, base: number) {
    const len = dist(a, b);
    const d = wallDir({ a, b });
    m.box(a, base, d, 0, len, 0.96, 1, -0.025, 0.025, 'tread');
    m.box(a, base, d, 0, len, 0.08, 0.1, -0.01, 0.01, 'fence-post');
    const posts = Math.max(1, Math.ceil(len / 1.2));
    for (let i = 0; i <= posts; i++) m.box(a, base, d, (i * len) / posts - 0.02, (i * len) / posts + 0.02, 0, 0.96, -0.02, 0.02, 'fence-post');
    const bars = Math.ceil(len / 0.11);
    for (let i = 1; i < bars; i++) m.box(a, base, d, (i * len) / bars - 0.006, (i * len) / bars + 0.006, 0.1, 0.96, -0.006, 0.006, 'fence-post');
  }

  private walkStep(dt: number) {
    const k = this.keys;
    const f = (k.has('z') || k.has('w') || k.has('arrowup') ? 1 : 0) - (k.has('s') || k.has('arrowdown') ? 1 : 0);
    const r = (k.has('d') || k.has('arrowright') ? 1 : 0) - (k.has('q') || k.has('a') || k.has('arrowleft') ? 1 : 0);
    if (!f && !r) return;
    const speed = 1.7 * dt * (k.has('shift') ? 1.8 : 1);
    const dx = (-Math.sin(this.walkYaw) * f + Math.cos(this.walkYaw) * r) * speed;
    const dz = (-Math.cos(this.walkYaw) * f - Math.sin(this.walkYaw) * r) * speed;
    const free = (x: number, y: number) => this.collide.every((s) => projectOnWall(s, { x, y }).distance > 0.28);
    const c = this.camera.position;
    if (free(c.x + dx, c.z)) c.x += dx;
    if (free(c.x, c.z + dz)) c.z += dz;
    this.invalidate();
  }

  private loop = (t: number) => {
    this.raf = requestAnimationFrame(this.loop);
    const dt = Math.min(0.05, (t - this.lastT) / 1000 || 0);
    this.lastT = t;
    if (this.following) {
      if (this.dirty) this.renderer.render(this.scene, this.camera);
      this.dirty = false;
      return;
    }
    if (this.opts?.mode === 'walk') this.walkStep(dt);
    else this.controls.update();
    const dx = this.shiftTo.x - this.shift.x;
    const dy = this.shiftTo.y - this.shift.y;
    if (dx || dy) {
      const near = Math.hypot(dx, dy) < 0.5;
      const k = near ? 1 : 1 - Math.exp(-dt * 14);
      this.shift = near ? { ...this.shiftTo } : { x: this.shift.x + dx * k, y: this.shift.y + dy * k };
      this.applyShift();
    }
    if (!this.dirty) return;
    this.dirty = false;
    this.renderer.render(this.scene, this.camera);
    this.twin?.follow(this);
    this.onFrame?.();
  };

  private follow(leader: HouseScene) {
    this.following = true;
    this.camera.copy(leader.camera, false);
    this.renderer.render(this.scene, this.camera);
    this.dirty = false;
  }

  project(v: THREE.Vector3) {
    this.camera.updateMatrixWorld();
    const p = v.clone().project(this.camera);
    return { x: ((p.x + 1) / 2) * this.host.clientWidth, y: ((1 - p.y) / 2) * this.host.clientHeight, visible: p.z < 1 && Math.abs(p.x) < 1 && Math.abs(p.y) < 1 };
  }

  /** Maison seule, sans le sol de présentation, une fois ses motifs chargés. */
  async house(p: Project, phase: Phase): Promise<THREE.Group> {
    this.update(p, { phase, mode: 'exterior', level: p.levels[0].id, cut: 1, hour: 12, season: 'summer', furniture: true, electrical: true, tint: false });
    const group = this.root!;
    group.children.at(-1)!.visible = false;
    await Promise.all((p.textures ?? []).map((x) => Object.assign(new Image(), { src: x.src }).decode().catch(() => {})));
    await new Promise((done) => setTimeout(done, 50));
    return group;
  }

  /** Angle courant, à garder. */
  pose(): Pose {
    const eye = this.camera.position;
    const target = this.opts?.mode === 'walk' ? eye.clone().add(this.camera.getWorldDirection(new THREE.Vector3())) : this.controls.target;
    const cm = (v: THREE.Vector3) => v.toArray().map((x) => Math.round(x * 1000) / 1000) as Pose['eye'];
    return { eye: cm(eye), target: cm(target) };
  }

  /** Revient à un angle gardé, une fois la maquette à jour. */
  place({ eye, target }: Pose) {
    this.camera.position.set(...eye);
    if (this.opts?.mode === 'walk') {
      const d = new THREE.Vector3(...target).sub(this.camera.position).normalize();
      this.walkYaw = Math.atan2(-d.x, -d.z);
      this.walkPitch = Math.asin(Math.max(-1, Math.min(1, d.y)));
      this.applyWalkLook();
      return;
    }
    this.controls.target.set(...target);
    this.controls.update();
    this.invalidate();
  }

  /** Décalage de la maquette à l'écran pour laisser la place aux panneaux, en part de la largeur. */
  get offset() {
    return this.shift.x / (this.host.clientWidth || 1);
  }

  /** Photo de la vue à la taille voulue, avec son fond, sans repères ni place réservée aux panneaux. */
  picture(width: number, height = Math.round((width * (this.host.clientHeight || 1)) / (this.host.clientWidth || 1))): HTMLCanvasElement {
    const ratio = this.renderer.getPixelRatio();
    const out = document.createElement('canvas');
    [out.width, out.height] = [width, height];
    const g = out.getContext('2d')!;
    const night = !!this.opts?.night;
    const fade = g.createRadialGradient(width / 2, height * (night ? 0.2 : 0.44), 0, width / 2, height * (night ? 0.2 : 0.44), Math.max(width, height) * 0.8);
    const tones = night ? ['#2b3650', '#1b2439', '#12182a'] : ['#faf5ec', '#f0e8da', '#e4d8c5'];
    tones.forEach((c, i) => fade.addColorStop([0, 0.55, 1][i], c));
    g.fillStyle = fade;
    g.fillRect(0, 0, width, height);
    this.overlay.visible = false;
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(width, height, false);
    this.camera.clearViewOffset();
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.render(this.scene, this.camera);
    g.drawImage(this.renderer.domElement, 0, 0, width, height);
    this.overlay.visible = true;
    this.renderer.setPixelRatio(ratio);
    this.resize();
    return out;
  }

  /** Cadre à nouveau toute la maquette. */
  fit(p: Project) {
    if (this.opts) this.frame(this.opts, p);
    this.invalidate();
  }

  /** Image exportée : recentrée, sans la place réservée aux panneaux. */
  screenshot(): string {
    this.camera.clearViewOffset();
    this.renderer.render(this.scene, this.camera);
    const url = this.renderer.domElement.toDataURL('image/png');
    this.applyShift();
    return url;
  }
}

/** Lueur douce autour d'une ampoule. */
function haloTexture(): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const fade = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  fade.addColorStop(0, 'rgba(255,255,255,1)');
  fade.addColorStop(0.18, 'rgba(255,255,255,0.42)');
  fade.addColorStop(0.5, 'rgba(255,255,255,0.1)');
  fade.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = fade;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}
