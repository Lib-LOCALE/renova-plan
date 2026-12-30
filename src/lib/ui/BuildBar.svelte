<script lang="ts">
  import { untrack } from 'svelte';
  import { BrickWall, ChevronLeft, ChevronRight, Fence, Hammer, ImagePlus, Layers, MoveHorizontal, PackagePlus, Pencil, Ruler, Scan, ScanSearch, Scissors, Shrub, Square, SquareDashed, StickyNote, X } from '@lucide/svelte';
  import { CATALOG, MATERIALS, OPENING_DEFAULTS, OUTDOOR_SURFACES, ROOM_CHIPS, type CatalogEntry } from '../model/catalog';
  import { WALL_COVERS, WALL_PAINTS } from '../model/covers';
  import { fencePlotPerimeter, wrapPlotAroundHouse } from '../model/ops';
  import { ANNEX_PRESETS, PLOT_PRESETS, ROOM_PRESETS, ZONE_PRESETS } from '../model/place';
  import { ROOF_KINDS, ROOF_WINDOW } from '../model/roof';
  import type { OpeningKind, OutdoorSurface, RoofKind, WallKind } from '../model/types';
  import { app, type Tool } from '../state/app.svelte';
  import { editor, type Placement } from '../state/editor.svelte';
  import { t } from '../state/i18n.svelte';
  import { surfaceTexture } from '../three/textures';
  import { requestThumbs, type ThumbSource } from '../three/thumbs';

  import Icon from './Icon.svelte';
  import type { IconName } from './icons';

  const ROOF_NAMES: Record<RoofKind, string> = { gable: 'Toit 2 pans', hip: 'Toit 4 pans', shed: 'Toit monopente', flat: 'Toit plat' };
  type Tile = { source?: ThumbSource; mine?: boolean; drop?: () => void; id: string; label: string; note?: string; sub?: string; brand?: string; thumb?: string; icon?: typeof Square; swatch?: string; place?: Placement; tool?: Tool; wall?: WallKind; zoneSurface?: OutdoorSurface; run?: () => void };
  const items = (g: CatalogEntry['group']): Tile[] =>
    CATALOG.filter((c) => c.group === g).map((c) => ({
      id: c.kind,
      label: c.label,
      note: c.note,
      sub: c.sub,
      brand: c.brand,
      thumb: `item:${c.kind}`,
      place: { type: 'item', kind: c.kind },
    }));
  const mine = (): Tile[] =>
    app.articles.map((a) => ({
      id: a.id,
      mine: true,
      drop: () => app.removeArticle(a.id),
      label: a.label,
      note: `${Math.round(a.w * 100)}×${Math.round(a.d * 100)}`,
      thumb: `mine:${[a.kind, a.w, a.d, a.h, a.color].join('_')}`,
      source: a,
      place: { type: 'item', kind: a.kind, article: a },
    }));
  /** Objets 3D importés dans ce projet, et la vignette qui en ajoute un. */
  const models = (): Tile[] => [
    { id: 'add-model', label: 'Mon objet 3D', note: 'GLB, OBJ', icon: PackagePlus, run: () => editor.importFile('.glb,.gltf,.obj,.mtl,.bin,image/*') },
    ...(app.project.models ?? []).map((m): Tile => ({
      id: m.id, mine: true, label: m.name, note: `${Math.round(m.w * 100)}×${Math.round(m.d * 100)}`, thumb: `model:${m.id}`,
      source: { kind: 'custom', w: m.w, d: m.d, h: m.h, elevation: 0, mesh: m }, place: editor.modelPlacement(m), drop: () => { editor.cancel(); app.removeModel(m.id); },
    })),
  ];
  const openings = (kinds: OpeningKind[]): Tile[] => kinds.map((k) => ({ id: k, label: OPENING_DEFAULTS[k].label, note: `${Math.round(OPENING_DEFAULTS[k].width * 100)} cm`, thumb: `opening:${k}`, place: { type: 'opening', kind: k } }));
  const material = (id: string) => {
    try {
      return ((surfaceTexture(id).image as HTMLCanvasElement).toDataURL?.('image/jpeg', 0.7)) ?? '';
    } catch {
      return '';
    }
  };
  /** Motifs photographiés, posés au sol ou au mur, et la vignette qui en ajoute un. */
  const photos = (place: (id: string) => Placement): Tile[] => [
    ...(app.project.textures ?? []).map((x): Tile => ({ id: x.id, label: x.name, swatch: `url(${x.src})`, place: place(x.id), drop: () => { editor.cancel(); app.removeTexture(x.id); } })),
    { id: 'add-photo', label: 'Mon motif', note: 'Photo', icon: ImagePlus, run: async () => { const id = await app.importTexture(); if (id) editor.startPlacing(place(id)); } },
  ];
  type Tab = { id: string; label: string; tiles: () => Tile[] };
  const FAMILIES: { id: IconName; label: string; tabs: Tab[] }[] = [
    {
      id: 'rooms', label: 'Pièces', tabs: [
        { id: 'rooms', label: 'Pièces', tiles: () => [
          { id: 'draw-room', label: 'Pièce libre', note: 'Glisser', icon: Square, tool: 'room' },
          ...ROOM_PRESETS.map((r): Tile => ({ id: r.id, label: r.name, note: `${r.w} × ${r.h} m`.replaceAll('.', ','), thumb: `room:${r.id}`, place: { type: 'room', preset: r } })),
        ] },
        { id: 'walls', label: 'Murs', tiles: () => [
          { id: 'wall', label: 'Cloison', note: 'Glisser', icon: Pencil, tool: 'wall', wall: 'partition' },
          { id: 'ext', label: 'Mur extérieur', note: 'Glisser', icon: BrickWall, tool: 'wall', wall: 'exterior' },
          { id: 'split', label: 'Couper un mur', note: 'Cliquer', icon: Scissors, tool: 'split' },
          { id: 'erase', label: 'Démolir', icon: Hammer, tool: 'erase' },
        ] },
        { id: 'stairs', label: 'Escaliers', tiles: () => [
          { id: 's1', label: 'Escalier droit', thumb: 'stair:straight', place: { type: 'stair', shape: 'straight' } },
          { id: 's2', label: 'Escalier tournant', thumb: 'stair:quarter', place: { type: 'stair', shape: 'quarter' } },
          { id: 's3', label: 'Escalier en U', thumb: 'stair:half', place: { type: 'stair', shape: 'half' } },
        ] },
        { id: 'roofs', label: 'Toits', tiles: () => [
          ...ROOF_KINDS.map((k): Tile => ({ id: `roof-${k.id}`, label: ROOF_NAMES[k.id], thumb: `roof:${k.id}`, run: () => app.coverHouse(k.id) })),
          ...items('Structure').filter((x) => x.id === ROOF_WINDOW),
        ] },
        { id: 'structure', label: 'Structure', tiles: () => items('Structure').filter((x) => x.id !== ROOF_WINDOW) },
      ],
    },
    {
      id: 'openings', label: 'Ouvertures', tabs: [
        { id: 'doors', label: 'Portes', tiles: () => openings(['door', 'double-door', 'sliding-door', 'passage', 'entry-door', 'garage-door']) },
        { id: 'windows', label: 'Fenêtres', tiles: () => openings(['window', 'french-window', 'bay-window']) },
      ],
    },
    {
      id: 'furniture', label: 'Meubles', tabs: [
        { id: 'living', label: 'Séjour', tiles: () => items('Séjour') },
        { id: 'kitchen', label: 'Cuisine', tiles: () => items('Cuisine') },
        { id: 'bedroom', label: 'Chambre', tiles: () => items('Chambre') },
        { id: 'bath', label: 'Bain', tiles: () => items('Bain') },
        { id: 'office', label: 'Bureau', tiles: () => items('Bureau') },
        { id: 'tech', label: 'Technique', tiles: () => items('Technique') },
        { id: 'mine', label: 'Mes meubles', tiles: () => [...mine(), ...models(), ...items('Mes meubles')] },
      ],
    },
    {
      id: 'garden', label: 'Jardin', tabs: [
        { id: 'plants', label: 'Aménager', tiles: () => items('Jardin') },
        { id: 'plot', label: 'Parcelle', tiles: () => [
          { id: 'draw-plot', label: 'Parcelle libre', note: 'Glisser', icon: SquareDashed, tool: 'plot' },
          { id: 'wrap-plot', label: 'Autour de la maison', note: 'Auto', icon: Scan, run: () => { app.commit((p) => void wrapPlotAroundHouse(p)); app.select([{ kind: 'plot', id: 'plot' }]); } },
          ...PLOT_PRESETS.map((pl): Tile => ({ id: pl.id, label: pl.name, note: `${pl.w}×${pl.h} m`, thumb: `plot:${pl.id}`, place: { type: 'plot', preset: pl } })),
        ] },
        { id: 'zones', label: 'Zones & Piscine', tiles: () => [
          { id: 'draw-pool', label: 'Piscine libre', note: 'Glisser', icon: Square, tool: 'zone', zoneSurface: 'water' },
          { id: 'draw-zone', label: 'Terrasse libre', note: 'Glisser', icon: Square, tool: 'zone', zoneSurface: 'wood-deck' },
          ...ZONE_PRESETS.map((z): Tile => ({ id: z.id, label: z.name, note: `${z.w}×${z.h} m`.replaceAll('.', ','), thumb: `zone:${z.id}`, place: { type: 'zone', preset: z } })),
        ] },
        { id: 'fences', label: 'Clôtures & Portails', tiles: () => [
          { id: 'low-wall', label: 'Murette', note: 'Glisser', icon: BrickWall, tool: 'wall', wall: 'low-wall' },
          { id: 'fence', label: 'Clôture', note: 'Glisser', icon: Fence, tool: 'wall', wall: 'fence' },
          { id: 'hedge', label: 'Haie', note: 'Glisser', icon: Shrub, tool: 'wall', wall: 'hedge' },
          { id: 'fence-plot', label: 'Clôturer la parcelle', note: 'Auto', icon: Fence, run: () => {
            if (!app.project.plot) return app.notify(t('Créez d’abord une parcelle.'), 'err');
            app.commit((p) => void fencePlotPerimeter(p, 'fence', app.drawStatus));
          } },
          ...openings(['gate', 'sliding-gate', 'wicket']),
        ] },
        { id: 'sheds', label: 'Garage & Abris', tiles: () => [
          ...ANNEX_PRESETS.map((a): Tile => ({ id: a.id, label: a.name, note: `${a.w}×${a.h} m`.replaceAll('.', ','), thumb: `annex:${a.id}`, place: { type: 'room', preset: a } })),
        ] },
      ],
    },
    {
      id: 'elec', label: 'Électricité', tabs: [
        { id: 'elec', label: 'Électricité', tiles: () => items('Électricité') },
      ],
    },
    {
      id: 'colors', label: 'Couleurs', tabs: [
        { id: 'floors', label: 'Sols', tiles: () => [
          ...MATERIALS.map((m): Tile => ({ id: m.id, label: m.label, swatch: `url(${material(m.id)})`, place: { type: 'floor', material: m.id } })),
          ...photos((id) => ({ type: 'floor', texture: id })),
        ] },
        { id: 'walls-covers', label: 'Murs', tiles: () => [
          { id: 'cover-none', label: 'Enduit blanc', swatch: '#f3f1eb', place: { type: 'cover', key: '' } },
          ...WALL_PAINTS.map((c): Tile => ({ id: c.color, label: c.label, swatch: c.color, place: { type: 'cover', key: `paint:${c.color}` } })),
          ...WALL_COVERS.map((m): Tile => ({ id: `wall-${m.id}`, label: m.label, swatch: `url(${material(m.id)})`, place: { type: 'cover', key: m.id } })),
          ...photos((id) => ({ type: 'cover', key: `tex:${id}` })),
        ] },
        { id: 'paints', label: 'Teintes du plan', tiles: () => [
          ...ROOM_CHIPS.map((c): Tile => ({ id: c.code, label: c.name, swatch: c.color, place: { type: 'color', color: c.color } })),
        ] },
        { id: 'outdoor', label: 'Extérieur', tiles: () => [
          ...OUTDOOR_SURFACES.filter((s) => s.id !== 'water').map((s): Tile => ({ id: `ext-${s.id}`, label: s.label, swatch: `url(${material(s.id)})`, place: { type: 'outdoor-surface', surface: s.id } })),
        ] },
      ],
    },
    {
      id: 'measure', label: 'Mesures', tabs: [
        { id: 'measure', label: 'Mesures', tiles: () => [
          { id: 'measure', label: 'Mesurer', icon: Ruler, tool: 'measure' },
          { id: 'dim', label: 'Ajouter une cote', icon: MoveHorizontal, tool: 'dim' },
          { id: 'note', label: 'Ajouter une note', icon: StickyNote, tool: 'note' },
          { id: 'detect', label: 'Détecter une pièce', icon: ScanSearch, tool: 'detect' },
          { id: 'layer', label: 'Photo de plan', icon: Layers, run: () => { app.selection = []; app.panel = 'props'; } },
        ] },
      ],
    },
  ];
  const ALL_TABS = FAMILIES.flatMap((f) => f.tabs);
  let family = $state<IconName | null>('rooms');
  let tab = $state('rooms');
  /** Dernier onglet ouvert dans chaque famille. */
  const lastTab: Partial<Record<IconName, string>> = {};
  let sub = $state('all');
  let query = $state('');
  let thumbs = $state<Record<string, string>>({});
  let tilesEl = $state<HTMLDivElement | null>(null);
  let canLeft = $state(false);
  let canRight = $state(false);
  const allTiles = $derived(ALL_TABS.find((x) => x.id === tab)!.tiles());
  const subs = $derived([...new Set(allTiles.map((x) => x.sub).filter(Boolean) as string[])]);
  const plain = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').replaceAll('×', 'x').toLowerCase();
  const words = $derived(plain(query).split(/\s+/).filter(Boolean));
  /** La recherche porte sur tout le catalogue, sans accents ni ordre des mots : « ballon 200 », « ikea evier ». */
  const index = $derived.by(() => {
    if (!words.length) return [];
    return ALL_TABS.flatMap((x) => x.tiles().filter((y) => y.place).map((tile) => ({ tile, text: plain([t(tile.label), tile.note, tile.brand, tile.sub && t(tile.sub), t(x.label)].join(' ')) })));
  });
  const tiles = $derived(words.length ? index.filter((x) => words.every((w) => x.text.includes(w))).map((x) => x.tile) : allTiles.filter((x) => sub === 'all' || x.sub === sub));
  const samePlace = (a: Placement | null, b?: Placement) => !!a && !!b && JSON.stringify(a) === JSON.stringify(b);

  const tabs = $derived(FAMILIES.find((f) => f.id === family)?.tabs ?? []);
  const open = $derived(!!family || words.length > 0);

  function selectTab(id: string) {
    tab = id;
    sub = 'all';
    query = '';
    if (family) lastTab[family] = id;
  }
  function selectFamily(f: (typeof FAMILIES)[number]) {
    if (family === f.id && !words.length) {
      family = null;
      return;
    }
    family = f.id;
    selectTab(lastTab[f.id] ?? f.tabs[0].id);
  }

  // Le cadran solaire demande de la hauteur : le tiroir se replie, puis revient comme avant.
  let before: IconName | null = null;
  $effect(() => {
    const sun = app.sun;
    untrack(() => {
      if (sun) {
        before = family;
        family = null;
        query = '';
      } else if (before) {
        family ??= before;
        before = null;
      }
    });
  });

  function updateScroll() {
    if (!tilesEl) return;
    canLeft = tilesEl.scrollLeft > 2;
    canRight = tilesEl.scrollLeft < tilesEl.scrollWidth - tilesEl.clientWidth - 2;
  }

  $effect(() => {
    void tab;
    void sub;
    void query;
    void open;
    const el = tilesEl;
    if (!el) return;
    el.scrollLeft = 0;
    const raf = requestAnimationFrame(updateScroll);
    const ro = new ResizeObserver(updateScroll);
    ro.observe(el);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  });

  function scrollStrip(dir: -1 | 1) {
    if (!tilesEl) return;
    tilesEl.scrollBy({ left: dir * Math.max(240, tilesEl.clientWidth * 0.72), behavior: 'smooth' });
  }

  function wheelX(e: WheelEvent) {
    const el = e.currentTarget as HTMLElement;
    if (el.scrollWidth <= el.clientWidth) return;
    const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (!delta) return;
    e.preventDefault();
    el.scrollLeft += delta;
  }

  $effect(() => {
    const wanted = (open ? tiles : []).flatMap((x): [string, ThumbSource?][] => (x.thumb ? [[x.thumb, x.source]] : []));
    untrack(() => requestThumbs(wanted, (k, v) => (thumbs[k] = v), () => editor.busy));
  });
  function setTool(tool: Tool, wall?: WallKind, zoneSurface?: OutdoorSurface) {
    editor.cancel();
    app.selection = [];
    if (wall) app.wallKind = wall;
    if (zoneSurface) app.zoneSurface = zoneSurface;
    app.tool = tool;
  }
  function press(tile: Tile, e: PointerEvent) {
    if (tile.place) {
      e.preventDefault();
      editor.startPlacing(tile.place, e);
    }
  }
  function click(tile: Tile) {
    if (tile.tool) setTool(tile.tool, tile.wall, tile.zoneSurface);
    tile.run?.();
  }
  const on = (tile: Tile) =>
    samePlace(editor.placing, tile.place) ||
    (!!tile.tool && app.tool === tile.tool && (!tile.wall || app.wallKind === tile.wall) && (!tile.zoneSurface || app.zoneSurface === tile.zoneSurface));
</script>

<section class="build" class:open data-ui aria-label={t('Catalogue')} bind:clientHeight={app.drawerHeight}>
  {#if open}
    <div class="head">
      {#if words.length}
        <div class="count" role="status">{tiles.length ? `${tiles.length} ${t('articles')}` : t('Aucun article trouvé. Posez un « Article sur mesure » depuis Mes meubles.')}</div>
      {:else}
        <div class="tabs" role="tablist" onwheel={wheelX}>
          {#if tabs.length > 1}
            {#each tabs as x (x.id)}<button role="tab" aria-selected={tab === x.id} onclick={() => selectTab(x.id)}>{t(x.label)}</button>{/each}
          {:else if subs.length > 1}
            <button role="tab" aria-selected={sub === 'all'} onclick={() => (sub = 'all')}>{t('Tout')}</button>
            {#each subs as s (s)}<button role="tab" aria-selected={sub === s} onclick={() => (sub = s)}>{t(s)}</button>{/each}
          {:else}
            <button role="tab" aria-selected="true">{t(tabs[0].label)}</button>
          {/if}
        </div>
        {#if tabs.length > 1 && subs.length > 1}
          <select class="filter" bind:value={sub} aria-label={t('Filtrer')}>
            <option value="all">{t('Tout')}</option>
            {#each subs as s (s)}<option value={s}>{t(s)}</option>{/each}
          </select>
        {/if}
      {/if}
      <label class="find">
        <Icon name="search" size={17} />
        <input type="search" bind:value={query} placeholder={t('Chercher')} aria-label={t('Chercher partout')} />
      </label>
    </div>
    <div class="tiles-wrap" class:more-left={canLeft} class:more-right={canRight}>
      <div class="tiles" bind:this={tilesEl} onscroll={updateScroll} onwheel={wheelX}>
        {#each tiles as tile (tile.id)}
          {@const Pic = tile.icon}
          <div class="cell">
            <button class="tile" class:on={on(tile)} title={`${t(tile.label)}${tile.brand ? ` — ${tile.brand}` : ''}${tile.note ? ` (${t(tile.note)})` : ''}`} onpointerdown={(e) => press(tile, e)} onclick={() => click(tile)}>
              <span class="pic" class:swatch={!!tile.swatch} style={tile.swatch ? `background:${tile.swatch} center/cover` : ''}>
                {#if tile.thumb && thumbs[tile.thumb]}<img src={thumbs[tile.thumb]} alt="" draggable="false" />{:else if Pic}<Pic size={32} />{/if}
              </span>
              <b>{t(tile.label)}</b>
              {#if tile.note}<small>{t(tile.note)}</small>{/if}
            </button>
            {#if tile.drop}{@const what = t(tile.mine ? 'Retirer de Mes meubles' : 'Retirer ce motif')}<button class="drop" title={what} aria-label={`${what} : ${tile.label}`} onclick={tile.drop}><X size={12} /></button>{/if}
          </div>
        {/each}
      </div>
      {#if canLeft}<button class="nav left" type="button" aria-label={t('Défiler à gauche')} onclick={() => scrollStrip(-1)}><ChevronLeft size={18} /></button>{/if}
      {#if canRight}<button class="nav right" type="button" aria-label={t('Défiler à droite')} onclick={() => scrollStrip(1)}><ChevronRight size={18} /></button>{/if}
    </div>
  {/if}
  <div class="families" role="group" aria-label={t('Catalogue')}>
    {#each FAMILIES as f (f.id)}
      <button title={t(f.label)} aria-pressed={family === f.id && !words.length} onclick={() => selectFamily(f)}><Icon name={f.id} /><span>{t(f.label)}</span></button>
    {/each}
  </div>
</section>

<style>
  .build { position: absolute; left: calc((100% - var(--side)) / 2); bottom: 22px; z-index: 14; width: min(880px, 100% - 330px - var(--side)); overflow: hidden; background: var(--panel); border-radius: 20px; box-shadow: var(--isle); transform: translateX(-50%); container-type: inline-size; }
  .head { display: flex; align-items: center; gap: 10px; min-width: 0; height: 50px; padding: 6px 14px 0; }
  .tabs { flex: 1; display: flex; gap: 2px; min-width: 0; overflow-x: auto; scrollbar-width: none; }
  .tabs button { position: relative; flex: none; height: 38px; padding: 0 11px; border: 0; background: transparent; color: var(--soft); font-size: 14px; font-weight: 550; white-space: nowrap; }
  .tabs button:hover { color: var(--ink); }
  .tabs button[aria-selected='true'] { color: var(--ink); font-weight: 650; }
  .tabs button[aria-selected='true']::after { content: ''; position: absolute; left: 0; right: 0; bottom: 3px; height: 2px; background: var(--on); border-radius: 2px; }
  .tabs button:focus-visible { outline-offset: -2px; border-radius: 8px; }
  .filter { flex: 0 0 auto; width: auto; max-width: 150px; field-sizing: content; min-height: 32px; height: 32px; padding: 0 6px; border-color: transparent; background: var(--panel-2); font-size: 13.5px; }
  .count { flex: 1; min-width: 0; padding-left: 8px; overflow: hidden; color: var(--soft); font-size: 14px; white-space: nowrap; text-overflow: ellipsis; }
  .find { flex: 0 0 auto; display: inline-flex; align-items: center; gap: 7px; height: 34px; padding: 0 9px; border-radius: 10px; color: var(--soft); }
  .find:hover, .find:focus-within { background: var(--panel-2); }
  .find input { width: 104px; min-height: 0; height: 30px; padding: 0; border: 0; background: transparent; color: var(--ink); font-size: 14px; outline: none; }
  .find input::placeholder { color: var(--soft); opacity: 1; }
  .tiles-wrap { position: relative; }
  .tiles { display: flex; gap: 4px; height: 112px; padding: 4px 12px 8px; overflow-x: auto; overflow-y: hidden; scrollbar-width: none; }
  .more-right .tiles { mask-image: linear-gradient(90deg, #000 calc(100% - 74px), transparent calc(100% - 20px)); }
  .more-left .tiles { mask-image: linear-gradient(270deg, #000 calc(100% - 74px), transparent calc(100% - 20px)); }
  .more-left.more-right .tiles { mask-image: linear-gradient(90deg, transparent 20px, #000 74px, #000 calc(100% - 74px), transparent calc(100% - 20px)); }
  .cell { position: relative; flex: 0 0 112px; display: grid; min-width: 0; }
  .tile { position: relative; display: grid; grid-template-rows: 70px auto; justify-items: center; align-content: start; gap: 5px; min-width: 0; padding: 4px 4px 5px; border: 0; border-radius: 12px; background: transparent; cursor: grab; touch-action: none; }
  .tile:hover { background: var(--panel-2); }
  .tile.on { background: var(--panel-2); box-shadow: inset 0 0 0 2px var(--on); }
  .tile:focus-visible { outline-offset: -2px; }
  .pic { display: grid; place-items: center; width: 100%; height: 70px; overflow: hidden; border-radius: 9px; color: var(--soft); }
  .pic.swatch { width: 84px; height: 62px; align-self: center; box-shadow: inset 0 0 0 1px rgb(0 0 0 / 0.08); }
  .pic img { width: 100%; height: 100%; object-fit: contain; pointer-events: none; }
  b { max-width: 100%; overflow: hidden; font-size: 13px; font-weight: 600; line-height: 1.2; white-space: nowrap; text-overflow: ellipsis; }
  small { position: absolute; top: 5px; right: 6px; padding: 0 5px; font-size: 12px; color: var(--soft); background: var(--panel); border-radius: 5px; opacity: 0; }
  .tile:hover small, .tile:focus-visible small, .tile.on small { opacity: 1; }
  .drop { position: absolute; top: 4px; left: 4px; display: grid; place-items: center; width: 22px; height: 22px; padding: 0; border: 0; border-radius: 7px; background: var(--panel); color: var(--soft); opacity: 0; }
  .cell:hover .drop, .drop:focus-visible { opacity: 1; }
  .drop:hover { color: var(--st-demolish); }
  .nav { position: absolute; top: 24px; display: grid; place-items: center; width: 32px; height: 32px; padding: 0; border: 0; border-radius: 50%; background: var(--panel); color: var(--ink); box-shadow: var(--isle); }
  .nav.left { left: 8px; }
  .nav.right { right: 8px; }
  .nav:hover { background: var(--panel-2); }
  .families { display: flex; gap: 2px; padding: 6px; background: var(--panel-2); }
  .families button { flex: 1 1 0; display: grid; justify-items: center; align-content: center; gap: 3px; min-width: 0; height: 54px; padding: 0; border: 0; border-radius: 12px; background: transparent; color: var(--soft); font-size: 13px; font-weight: 550; }
  .families button:hover { color: var(--ink); }
  .families button[aria-pressed='true'] { background: var(--panel); color: var(--on); font-weight: 650; box-shadow: 0 1px 3px rgb(80 58 30 / 0.16); }
  @container (max-width: 800px) { .filter { display: none; } }
  @container (max-width: 560px) { .families span { display: none; } .families button { height: 44px; } }
</style>
