import { NEWS, unseenNews, type News } from './news';
import { boardCsv } from '../model/electric';
import { estimateCsv } from '../model/estimate';
import { parseProject } from '../model/migrate';
import { bounds } from '../model/geometry';
import { coverWithRoof } from '../model/roof';
import { builtPoints, duplicateRefs, levelBounds, removeLevel, setStatus } from '../model/ops';
import { duplicateBeside } from '../model/place';
import { clampHour, type Season } from '../model/sun';
import { blankProject, sampleFlat, sampleHouseWithGarden } from '../model/templates';
import type { Item, OutdoorSurface, Phase, Photo, Project, Pt, Ref, RoofKind, Status, View, WallKind } from '../model/types';
import { uid } from '../model/types';
import { nextName, takePictures, withPictures } from '../model/views';
import { standaloneSvg } from '../plan/markup';
import type { Pose, ViewMode } from '../three/scene';
import { t } from './i18n.svelte';
import { exportFile, fileBytes, openProjectFile, pickFiles, readImage, readPhoto, saveProjectFile } from './platform';
import { beforeAfter, putPictures, syncPictures } from './pictures';

export type Tool = 'select' | 'erase' | 'wall' | 'room' | 'detect' | 'split' | 'dim' | 'note' | 'measure' | 'calibrate' | 'plot' | 'zone' | 'pin';
export type ViewLayout = 'plan' | 'split' | '3d';
export type Panel = 'props' | 'rooms' | 'budget' | 'sun' | 'networks';
export type Theme = 'light' | 'dark' | 'dracula';

/** Place prise sur les bords par les panneaux flottants, en pixels. */
export interface Insets { left: number; right: number; top: number; bottom: number }

const AUTOSAVE = 'renovaplan.autosave.v2';
const PREFS = 'renovaplan.prefs.v3';
const MINE = 'renovaplan.articles.v1';
const SEEN = 'renovaplan.nouveautes';
const MAX_HISTORY = 120;

/** Article personnel : un modèle du catalogue avec ses propres cotes, nom et prix. */
export type MyArticle = Pick<Item, 'kind' | 'w' | 'd' | 'h' | 'elevation' | 'color' | 'cost' | 'model'> & { id: string; label: string };

/** Ce que la vue 3D sait faire pour le reste de l'application, tant qu'elle est affichée. */
export interface Camera3d {
  /** Décalage de la maquette à l'écran, que l'image exportée n'a pas. */
  offset(): number;
  pose: () => Pose;
  /** Photo de la vue ; avec une phase, du même angle à ce moment du chantier. */
  picture: (width: number, phase?: Phase, height?: number) => HTMLCanvasElement;
}

/** Copie de travail : les photos de plan, lourdes et jamais modifiées, restent partagées. */
function cloneProject(p: Project): Project {
  // Les images sont partagées entre les versions : les recopier à chaque geste coûterait cher.
  const { underlays, textures, models, views, photos, ...rest } = p;
  return { ...structuredClone(rest), underlays: underlays.map((u) => ({ ...u })), textures: textures?.map((x) => ({ ...x })), models: models && [...models], views: views?.map((v) => ({ ...v })), photos: photos?.map((x) => ({ ...x })) };
}

function loadArticles(): MyArticle[] {
  try {
    const list = JSON.parse(store(MINE) ?? '[]');
    return Array.isArray(list) ? list.filter((a) => a?.id && a.kind && a.label && a.w > 0 && a.d > 0 && a.h > 0) : [];
  } catch {
    return [];
  }
}

function store(key: string, value?: string): string | null {
  try {
    if (value !== undefined) localStorage.setItem(key, value);
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function seedProject(): Project | null {
  const node = typeof document !== 'undefined' ? document.getElementById('renova-seed') : null;
  if (!node?.textContent) return null;
  try {
    return parseProject(node.textContent);
  } catch {
    return null;
  }
}

/** Les modèles sont écrits en français : on nomme projet, niveaux et pièces dans la langue de l'interface. */
function localized(p: Project): Project {
  p.name = t(p.name);
  for (const l of p.levels) l.name = t(l.name);
  for (const r of p.rooms) r.name = t(r.name);
  for (const w of p.works) [w.lot, w.label] = [t(w.lot), t(w.label)];
  return p;
}

class AppState {
  project = $state.raw<Project>(localized(blankProject()));
  level = $state('l0');
  phase = $state<Phase>('after');
  layout = $state<ViewLayout>('plan');
  panel = $state<Panel | null>(null);
  tool = $state<Tool>('select');
  wallKind = $state<WallKind>('partition');
  zoneSurface = $state<OutdoorSurface>('wood-deck');
  drawStatus = $state<Status>('new');
  selection = $state.raw<Ref[]>([]);
  hoverRoom = $state<string | null>(null);
  grid = $state(0.05);
  snap = $state(true);
  showFurniture = $state(true);
  showElectrical = $state(true);
  showWater = $state(false);
  networkTab = $state<'elec' | 'water'>('elec');
  networkFocus = $state.raw<string[]>([]);
  showLabels = $state(true);
  showDims = $state(false);
  theme = $state<Theme>('light');
  dialog = $state<null | 'new' | 'help' | 'report' | 'news' | 'sheets' | 'pdf' | 'photo'>(null);
  /** Plan PDF choisi, en attente de sa page et de son échelle. */
  pdf = $state.raw<{ name: string; data: Uint8Array } | null>(null);
  toast = $state<{ text: string; kind: 'ok' | 'err' } | null>(null);
  filePath = $state<string | null>(null);
  dirty = $state(false);
  fitTick = $state(0);
  mode3d = $state<ViewMode>('level');
  wallCut = $state(0.55);
  private clock = $state(15);
  season = $state<Season>('summer');
  /** Nuit tombée : seules les lampes posées éclairent la 3D. */
  night = $state(false);
  /** Cadran solaire et pilote affichés. */
  sun = $state(false);
  /** Hauteur du tiroir du bas, mesurée à l'écran. */
  drawerHeight = $state(216);
  past = $state.raw<Project[]>([]);
  future = $state.raw<Project[]>([]);
  articles = $state.raw<MyArticle[]>(loadArticles());
  news = $state.raw<News[]>(NEWS);
  shot: (() => string | null) | null = null;
  camera = $state.raw<Camera3d | null>(null);
  /** Pellicule des vues et photos, à la place du tiroir. */
  film = $state(false);
  viewId = $state<string | null>(null);
  photoId = $state<string | null>(null);
  /** Rideau Avant / Après sur la 3D, et sa place dans la largeur. */
  compare = $state(false);
  split = $state(0.5);
  /** Angle à prendre dès que la maquette est à jour. */
  nextPose: Pose | null = null;
  poseTick = $state(0);
  /** Photos en pleine taille, par identifiant. */
  pictures = $state.raw<Record<string, string>>({});
  private picturesReady: Promise<void> = Promise.resolve();
  zoomPlan: ((factor: number) => void) | null = null;
  /** Change à chaque projet ouvert : une réponse tardive du réseau reconnaît le sien. */
  session = 0;
  private autosaveFailed = false;
  private toastTimer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    const prefs = store(PREFS);
    if (prefs) {
      try {
        const v = JSON.parse(prefs);
        this.theme = v.theme ?? 'light';
        this.grid = v.grid ?? 0.05;
        this.layout = v.layout ?? 'plan';
        this.snap = v.snap ?? true;
      } catch {
        /* préférences illisibles : valeurs par défaut */
      }
    }
    const seeded = seedProject();
    const saved = store(AUTOSAVE);
    const demo = typeof location !== 'undefined' && new URLSearchParams(location.search).get('demo') === '1';
    if (seeded) this.adopt(seeded);
    else if (saved) {
      try {
        this.adopt(parseProject(saved));
      } catch {
        /* sauvegarde automatique illisible : on repart du plan vierge */
      }
    } else if (demo) {
      this.adopt(localized(sampleHouseWithGarden()));
      this.layout = 'split';
    }
    // Une seule fois après une mise à jour ; jamais à la toute première ouverture.
    const fresh = seeded || demo ? [] : unseenNews(store(SEEN), !!(prefs || saved));
    if (fresh.length) this.showNews(fresh);
    if (!seeded && !demo) store(SEEN, NEWS[0].version);
  }

  get hour() {
    return this.clock;
  }
  /** Choisir une heure de la journée ramène le jour. */
  set hour(h: number) {
    this.clock = h;
    this.night = false;
  }

  get levelInfo() {
    return this.project.levels.find((l) => l.id === this.level) ?? this.project.levels[0];
  }

  /** Le plan et la maquette se centrent dans la place laissée libre par les panneaux. */
  insets(view: '3d' | 'plan'): Insets {
    let right = this.panel && (view === '3d' || this.layout === 'plan') ? 358 : 0;
    // Le pilote du soleil garde sa colonne tant qu'il reste assez de place pour la vue.
    if (this.sun && this.layout !== 'split' && window.innerWidth - right - 392 > 520) right += 392;
    return { left: 0, right, top: 66, bottom: this.drawerHeight + 22 };
  }

  showNews(list = NEWS) {
    this.news = list;
    this.dialog = 'news';
  }

  toggleSun() {
    this.sun = !this.sun;
    if (this.sun) {
      this.clock = clampHour(this.project, this.season, this.hour);
      // Sur une petite fenêtre, le pilote suffit : il propose lui-même d'ouvrir le panneau.
      if (window.innerWidth >= 1200) this.panel = 'sun';
    } else if (this.panel === 'sun') this.panel = null;
  }

  setSeason(season: Season) {
    this.season = season;
    this.clock = clampHour(this.project, season, this.hour);
  }

  /** Pose une image de plan sous le niveau courant ; sans largeur connue, l'échelle reste à régler. */
  layPlan(img: { src: string; aspect: number }, width?: number) {
    const pts = levelBounds(this.project, this.level);
    const b = pts.length ? bounds(pts) : { minX: 0, minY: 0, w: 8 };
    this.commit((p) => {
      p.underlays = p.underlays.filter((u) => u.level !== this.level);
      p.underlays.push({ level: this.level, src: img.src, x: b.minX, y: b.minY, width: width ?? Math.max(b.w, 8), aspect: img.aspect, opacity: 0.5, visible: true });
    });
    if (this.layout === '3d') this.layout = 'plan';
    this.fitTick++;
    if (width) return this.notify(t('Plan posé à l’échelle.'));
    this.setTool('calibrate');
    this.notify(t('Glissez sur une longueur connue pour régler l’échelle.'));
  }

  /** Photo, scan ou PDF d'un plan. */
  importPlan() {
    return this.importFile('image/*,.pdf');
  }

  /** Reconnaît le fichier choisi à son extension. Rend l'identifiant d'un objet 3D prêt à poser. */
  async importFile(accept = '.sh3d,.pdf,.glb,.gltf,.obj,.mtl,.bin,image/*'): Promise<string | null> {
    try {
      const files = await pickFiles(accept, /obj/.test(accept));
      if (!files.length) return null;
      const find = (re: RegExp) => files.find((f) => re.test(f.name));
      const house = find(/\.sh3d$/i);
      if (house) return await this.importSh3d(house);
      const pdf = find(/\.pdf$/i);
      if (pdf) {
        this.pdf = { name: pdf.name, data: await fileBytes(pdf) };
        this.dialog = 'pdf';
        return null;
      }
      if (find(/\.(glb|gltf|obj)$/i)) {
        this.notify(t('Lecture du fichier…'));
        const { readMeshFiles } = await import('../exchange/mesh');
        const model = await readMeshFiles(await Promise.all(files.map(async (f) => ({ name: f.name, data: await fileBytes(f) }))));
        this.commit((p) => void (p.models ??= []).push(model));
        return model.id;
      }
      const image = files.find((f) => f.type.startsWith('image/'));
      if (!image) throw new Error('Ce format de fichier n’est pas pris en charge.');
      this.layPlan(await readImage(image));
    } catch (e) {
      this.notify(t(e instanceof Error ? e.message : String(e)), 'err');
    }
    return null;
  }

  private async importSh3d(file: File): Promise<null> {
    if (!(await this.canReplaceProject())) return null;
    this.notify(t('Lecture du fichier…'));
    const [{ readSh3d }, { sh3dModel }] = await Promise.all([import('../exchange/sh3d'), import('../exchange/mesh')]);
    const { project, skipped } = await readSh3d(await fileBytes(file), file.name.replace(/\.[^.]+$/, ''), sh3dModel);
    this.adopt(project);
    this.phase = 'after';
    this.tool = 'select';
    // Le projet n'existe encore dans aucun fichier RenovaPlan.
    this.markChanged();
    if (this.autosaveFailed) return null;
    const lost = skipped ? ` · ${skipped} ${t('éléments non repris')}` : '';
    this.notify(`${project.walls.length} ${t('murs')}, ${project.rooms.length} ${t('pièces')}, ${project.items.length} ${t('meubles')}${lost}`);
    return null;
  }

  /** Retire un objet importé et ses exemplaires posés. */
  removeModel(id: string) {
    this.commit((p) => {
      p.models = p.models?.filter((m) => m.id !== id);
      p.items = p.items.filter((i) => i.model !== id);
    });
    this.dropMissing();
    this.notify(t('Objet retiré, Ctrl+Z pour revenir'));
  }

  /** Photo d'un carrelage, d'un papier peint ou d'un parquet, prête à poser. Renvoie son identifiant. */
  async importTexture(): Promise<string | null> {
    try {
      const [file] = await pickFiles('image/*');
      if (!file) return null;
      const img = await readImage(file, 1024);
      const id = uid('x');
      this.commit((p) => void (p.textures ??= []).push({ id, name: img.name || t('Mon motif'), src: img.src, aspect: img.aspect, width: 1, price: 60 }));
      return id;
    } catch (e) {
      this.notify(e instanceof Error ? e.message : String(e), 'err');
      return null;
    }
  }

  removeTexture(id: string) {
    this.commit((p) => {
      p.textures = p.textures?.filter((x) => x.id !== id);
      const gone = (c?: { key: string }) => c?.key === `tex:${id}`;
      for (const r of p.rooms) {
        if (r.floorTexture === id) r.floorTexture = undefined;
        if (r.wall === `tex:${id}`) r.wall = undefined;
        if (r.covers) r.covers = Object.fromEntries(Object.entries(r.covers).filter(([, c]) => !gone(c)));
      }
      for (const w of p.walls) if (w.covers) w.covers = { front: gone(w.covers.front) ? undefined : w.covers.front, back: gone(w.covers.back) ? undefined : w.covers.back };
    });
  }

  savePrefs() {
    store(PREFS, JSON.stringify({ theme: this.theme, grid: this.grid, layout: this.layout, snap: this.snap }));
  }

  adopt(p: Project, path: string | null = null) {
    this.session++;
    this.loadPictures(p);
    this.project = p;
    this.level = p.levels[0]?.id ?? 'l0';
    this.selection = [];
    this.viewId = null;
    this.past = [];
    this.future = [];
    this.filePath = path;
    this.dirty = false;
    this.fitTick++;
    store(AUTOSAVE, JSON.stringify(p));
  }

  private loadPictures(p: Project) {
    const session = this.session;
    const known = takePictures(p);
    this.pictures = known;
    if (typeof indexedDB === 'undefined') return;
    this.picturesReady = syncPictures((p.photos ?? []).map((x) => x.id), known)
      .then((all) => {
        if (session === this.session) this.pictures = { ...all, ...this.pictures };
      })
      .catch(() => {
        if (p.photos?.length) this.notify(t('Sauvegarde automatique impossible : enregistrez le projet dans un fichier.'), 'err');
      });
  }

  /** Garde l'angle courant avec sa lumière et sa phase. */
  keepView(): string | null {
    if (!this.camera) {
      this.notify(t('Ouvrez la vue 3D pour garder un angle.'), 'err');
      return null;
    }
    const id = uid('v');
    const view: View = {
      id,
      name: nextName(t('Vue'), this.project.views ?? []),
      mode: this.mode3d, level: this.level, phase: this.phase, cut: this.wallCut, hour: this.hour, season: this.season, night: this.night || undefined,
      ...this.camera.pose(),
      thumb: this.camera.picture(320, undefined, 200).toDataURL('image/jpeg', 0.8),
    };
    this.commit((p) => void (p.views ??= []).push(view));
    this.viewId = id;
    return id;
  }

  openView(v: View) {
    if (this.layout === 'plan') this.layout = '3d';
    this.level = this.project.levels.some((l) => l.id === v.level) ? v.level : this.project.levels[0].id;
    this.mode3d = v.mode;
    const compare = this.compare;
    this.setPhase(compare ? 'after' : v.phase);
    this.compare = compare;
    this.viewId = v.id;
    this.wallCut = v.cut;
    this.season = v.season;
    this.clock = v.hour;
    this.night = !!v.night;
    this.nextPose = { eye: v.eye, target: v.target };
    this.poseTick++;
  }

  toggleCompare() {
    if (this.compare) return void (this.compare = false);
    if (this.layout === 'plan') this.layout = '3d';
    this.setPhase('after');
    this.compare = true;
  }

  openPhoto(id: string) {
    this.photoId = id;
    this.dialog = 'photo';
  }

  /** Attend un clic sur le plan ou la maquette pour épingler la photo. */
  startPin(id: string) {
    this.photoId = id;
    this.dialog = null;
    this.film = true;
    if (this.mode3d === 'walk' || this.mode3d === 'exterior') this.mode3d = 'level';
    this.setTool('pin');
  }

  pinPhoto(at: Pt) {
    const id = this.photoId;
    this.tool = 'select';
    this.commit((p) => {
      const x = p.photos?.find((e) => e.id === id);
      if (x) [x.at, x.level] = [at, this.level];
    });
  }

  /** Ajoute des photos de chantier au niveau courant. Renvoie leurs identifiants. */
  async addPhotos(): Promise<string[]> {
    const files = await pickFiles('image/*', true);
    const session = this.session;
    const list: Photo[] = [];
    const full: Record<string, string> = {};
    let failed = '';
    for (const f of files) {
      try {
        const { src, ...x } = await readPhoto(f);
        const id = uid('ph');
        full[id] = src;
        // « IMG_2041 » n'apprend rien : ces photos se numérotent.
        if (/^(img|dsc|dcim|pxl|p\d|whatsapp|image|\d)/i.test(x.name)) x.name = nextName(t('Photo'), [...(this.project.photos ?? []), ...list]);
        list.push({ id, level: this.level, ...x });
      } catch (e) {
        failed = `${f.name} : ${t(e instanceof Error ? e.message : String(e))}`;
      }
    }
    if (session !== this.session) return [];
    if (list.length) {
      this.pictures = { ...this.pictures, ...full };
      this.commit((p) => void (p.photos ??= []).push(...list));
      await putPictures(full).catch(() => (failed ||= t('Sauvegarde automatique impossible : enregistrez le projet dans un fichier.')));
    }
    if (failed) this.notify(failed, 'err');
    return list.map((x) => x.id);
  }

  private touched(previous: Project) {
    this.past = [...this.past.slice(-MAX_HISTORY + 1), previous];
    this.future = [];
    this.markChanged();
  }

  private markChanged() {
    this.dirty = true;
    const text = JSON.stringify(this.project);
    const ok = store(AUTOSAVE, text) === text;
    if (!ok && !this.autosaveFailed) this.notify(t('Sauvegarde automatique impossible : enregistrez le projet dans un fichier.'), 'err');
    this.autosaveFailed = !ok;
  }

  /** Garde un meuble réglé (nom, cotes, prix, couleur) pour le reposer depuis « Mes meubles ». */
  keepArticle(i: Item, label: string) {
    const { kind, w, d, h, elevation, color, cost } = i;
    const same = this.articles.find((a) => a.label === label);
    const article: MyArticle = { id: same?.id ?? uid('a'), label, kind, w, d, h, elevation, color, cost };
    const next = same ? this.articles.map((a) => (a === same ? article : a)) : [...this.articles, article];
    this.saveArticles(next, `${label} · ${t('ajouté à Mes meubles')}`);
  }

  removeArticle(id: string) {
    this.saveArticles(this.articles.filter((a) => a.id !== id));
  }

  private saveArticles(next: MyArticle[], done?: string) {
    const text = JSON.stringify(next);
    if (store(MINE, text) !== text) return this.notify(t('Enregistrement impossible'), 'err');
    this.articles = next;
    if (done) this.notify(done);
  }

  /** Modification unitaire : copie, applique, empile dans l'historique. */
  commit(fn: (p: Project) => void) {
    const before = this.project;
    const next = cloneProject(before);
    fn(next);
    this.project = next;
    this.touched(before);
  }

  /** Geste en cours : repart toujours de l'état initial pour éviter les dérives. */
  preview(base: Project, fn: (p: Project) => void) {
    const next = cloneProject(base);
    fn(next);
    this.project = next;
  }

  endPreview(base: Project) {
    if (base !== this.project) this.touched(base);
  }

  undo() {
    const prev = this.past.at(-1);
    if (!prev) return;
    this.future = [this.project, ...this.future];
    this.past = this.past.slice(0, -1);
    this.project = prev;
    this.dropMissing();
    this.markChanged();
  }

  redo() {
    const next = this.future[0];
    if (!next) return;
    this.past = [...this.past, this.project];
    this.future = this.future.slice(1);
    this.project = next;
    this.dropMissing();
    this.markChanged();
  }

  private dropMissing() {
    const p = this.project;
    const has = (r: Ref) => {
      if (r.kind === 'plot') return !!p.plot;
      const list: { id: string }[] = { wall: p.walls, opening: p.openings, room: p.rooms, zone: p.zones ?? [], item: p.items, stair: p.stairs, dim: p.dims, note: p.notes }[r.kind];
      return list.some((e) => e.id === r.id);
    };
    this.selection = this.selection.filter(has);
    if (!p.levels.some((l) => l.id === this.level)) this.level = p.levels[0].id;
  }

  select(refs: Ref[]) {
    this.selection = refs;
  }

  setTool(tool: Tool) {
    this.tool = tool;
    if (tool !== 'select') this.selection = [];
  }

  setPhase(phase: Phase) {
    this.phase = phase;
    this.compare = false;
    this.drawStatus = phase === 'before' ? 'existing' : 'new';
    this.selection = [];
  }

  /** Pose ou change le toit du dernier étage bâti, puis montre ses réglages. */
  coverHouse(kind: RoofKind) {
    const top = [...this.project.levels].reverse().find((l) => builtPoints(this.project, l.id).length > 2);
    if (!top) return this.notify(t('Dessinez d’abord des murs à ce niveau.'), 'err');
    this.commit((p) => void coverWithRoof(p, top.id, kind));
    this.level = top.id;
    this.selection = [];
    this.panel = 'props';
    if (this.layout !== 'plan') this.mode3d = 'exterior';
    setTimeout(() => document.getElementById('toiture')?.scrollIntoView({ block: 'start' }));
  }

  removeLevel() {
    const { id, name } = this.levelInfo;
    const at = this.project.levels.findIndex((l) => l.id === id);
    this.commit((p) => removeLevel(p, id));
    this.level = this.project.levels[Math.max(0, at - 1)].id;
    this.selection = [];
    this.notify(`${name} · ${t('étage supprimé, Ctrl+Z pour revenir')}`);
  }

  duplicateSelection() {
    if (!this.selection.length) return;
    let out: Ref[] = [];
    const refs = this.selection;
    this.commit((p) => {
      out = duplicateRefs(p, refs);
      if (refs.length !== 1 || refs[0].kind !== 'item') return;
      const source = p.items.find((i) => i.id === refs[0].id);
      const copy = p.items.find((i) => i.id === out[0].id);
      if (source && copy) duplicateBeside(p, this.phase, source, copy);
    });
    this.selection = out;
  }

  statusSelection(status: Status) {
    const refs = this.selection;
    this.commit((p) => setStatus(p, refs, status));
  }

  notify(text: string, kind: 'ok' | 'err' = 'ok') {
    this.toast = { text, kind };
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => (this.toast = null), kind === 'err' ? 6000 : 2600);
  }

  private async canReplaceProject() {
    return !this.dirty || window.confirm(t('Abandonner les modifications non enregistrées du projet actuel ?'));
  }

  async newFrom(kind: 'blank' | 'flat' | 'house') {
    if (!(await this.canReplaceProject())) return;
    const sample = kind === 'blank' ? blankProject() : kind === 'flat' ? sampleFlat() : sampleHouseWithGarden();
    this.adopt(localized(sample));
    this.dialog = null;
    this.tool = 'select';
  }

  async open() {
    try {
      const f = await openProjectFile();
      if (!f) return;
      const project = parseProject(f.text);
      if (!(await this.canReplaceProject())) return;
      this.adopt(project, f.path);
      this.notify(`${f.name} ${t('ouvert')}`);
    } catch (e) {
      this.notify(e instanceof Error ? e.message : t("Impossible d'ouvrir ce fichier."), 'err');
    }
  }

  async save(as = false) {
    try {
      const snapshot = this.project;
      await this.picturesReady;
      const path = await saveProjectFile(this.safeName, JSON.stringify(withPictures(snapshot, this.pictures), null, 1), as ? null : this.filePath);
      if (!path || this.project !== snapshot) return;
      this.filePath = path.includes('\\') || path.includes('/') ? path : null;
      this.dirty = false;
      this.notify(t('Projet enregistré'));
    } catch (e) {
      this.notify(`${t('Enregistrement impossible')} : ${e instanceof Error ? e.message : e}`, 'err');
    }
  }

  get safeName() {
    return this.project.name.replace(/[^\p{L}\p{N} _-]+/gu, '').trim() || 'projet';
  }

  private async exported(run: () => Promise<string | null>) {
    try {
      const out = await run();
      if (out) this.notify(`${t('Exporté')} : ${out.split(/[\\/]/).pop()}`);
    } catch (e) {
      this.notify(`${t('Export impossible')} : ${e instanceof Error ? e.message : e}`, 'err');
    }
  }

  exportSvg() {
    const name = `${this.safeName} - ${this.levelInfo.name}.svg`;
    return this.exported(() => exportFile(name, standaloneSvg(this.project, this.level, this.phase, { tr: t, dims: this.showDims, labels: this.showLabels, furniture: this.showFurniture, electrical: this.showElectrical }), 'image/svg+xml'));
  }

  exportCsv() {
    return this.exported(() => exportFile(`${this.safeName} - chiffrage.csv`, estimateCsv(this.project), 'text/csv'));
  }

  exportBoardCsv() {
    return this.exported(() => exportFile(`${this.safeName} - tableau.csv`, boardCsv(this.project, this.phase, t), 'text/csv;charset=utf-8'));
  }

  exportDxf() {
    return this.exported(async () => {
      const { cp1252, projectDxf } = await import('../exchange/dxf');
      const text = projectDxf(this.project, { phase: this.phase, tr: t, furniture: this.showFurniture, electrical: this.showElectrical });
      return exportFile(`${this.safeName}.dxf`, cp1252(text), 'image/vnd.dxf');
    });
  }

  exportGlb() {
    this.notify(t('Préparation du fichier…'));
    return this.exported(async () => {
      const { projectGlb } = await import('../exchange/glb');
      return exportFile(`${this.safeName}.glb`, await projectGlb(this.project, this.phase), 'model/gltf-binary');
    });
  }

  exportPng() {
    const { compare, camera } = this;
    if (!camera) return this.notify(t('Ouvrez la vue 3D pour exporter une image.'), 'err');
    // Le trait coupe la maison au même endroit que sur l'écran.
    const split = Math.max(0.1, Math.min(0.9, this.split + camera.offset()));
    return this.exported(async () => {
      const blob = await new Promise<Blob | null>((done) => (compare ? beforeAfter(camera.picture(3840, 'before'), camera.picture(3840, 'after'), split, [t('Avant'), t('Après')]) : camera.picture(3840)).toBlob(done, 'image/png'));
      if (!blob) throw new Error(t('Image trop grande pour cette carte graphique.'));
      return exportFile(`${this.safeName} - ${compare ? t('avant après') : '3D'}.png`, new Uint8Array(await blob.arrayBuffer()), 'image/png');
    });
  }
}

export const app = new AppState();
