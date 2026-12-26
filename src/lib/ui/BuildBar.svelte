<script lang="ts">
  import { untrack } from 'svelte';
  import { Armchair, Bath, BedDouble, BrickWall, ChevronLeft, ChevronRight, CookingPot, DoorOpen, Fence, Hammer, Lamp, LandPlot, Layers, MousePointer2, MoveHorizontal, Package, PaintRoller, Pencil, Plug, Ruler, Scan, ScanSearch, Search, Shrub, Square, SquareDashed, StickyNote, AppWindow, Trees, Wrench, X } from '@lucide/svelte';
  import { CATALOG, MATERIALS, OPENING_DEFAULTS, OUTDOOR_SURFACES, ROOM_CHIPS, type CatalogEntry } from '../model/catalog';
  import { fencePlotPerimeter, wrapPlotAroundHouse } from '../model/ops';
  import { ANNEX_PRESETS, PLOT_PRESETS, ROOM_PRESETS, ZONE_PRESETS } from '../model/place';
  import type { OpeningKind, OutdoorSurface, WallKind } from '../model/types';
  import { app, type Tool } from '../state/app.svelte';
  import { editor, type Placement } from '../state/editor.svelte';
  import { t } from '../state/i18n.svelte';
  import { surfaceTexture } from '../three/textures';
  import { requestThumbs, type ThumbSource } from '../three/thumbs';

  type Tile = { source?: ThumbSource; mine?: boolean; id: string; label: string; note?: string; sub?: string; brand?: string; thumb?: string; icon?: typeof Armchair; swatch?: string; place?: Placement; tool?: Tool; wall?: WallKind; zoneSurface?: OutdoorSurface; run?: () => void };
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
      label: a.label,
      note: `${Math.round(a.w * 100)}×${Math.round(a.d * 100)}`,
      thumb: `mine:${[a.kind, a.w, a.d, a.h, a.color].join('_')}`,
      source: a,
      place: { type: 'item', kind: a.kind, article: a },
    }));
  const openings = (kinds: OpeningKind[]): Tile[] => kinds.map((k) => ({ id: k, label: OPENING_DEFAULTS[k].label, note: `${Math.round(OPENING_DEFAULTS[k].width * 100)} cm`, thumb: `opening:${k}`, place: { type: 'opening', kind: k } }));
  const material = (id: string) => {
    try {
      return ((surfaceTexture(id).image as HTMLCanvasElement).toDataURL?.('image/jpeg', 0.7)) ?? '';
    } catch {
      return '';
    }
  };
  const TABS: { id: string; label: string; icon: typeof Armchair; tiles: () => Tile[] }[] = [
    {
      id: 'build', label: 'Pièces et murs', icon: BrickWall, tiles: () => [
        { id: 'draw-room', label: 'Pièce libre', note: 'Glisser', icon: Square, tool: 'room' },
        { id: 'wall', label: 'Cloison', note: 'Glisser', icon: Pencil, tool: 'wall', wall: 'partition' },
        { id: 'ext', label: 'Mur extérieur', note: 'Glisser', icon: BrickWall, tool: 'wall', wall: 'exterior' },
        ...ROOM_PRESETS.map((r): Tile => ({ id: r.id, label: r.name, note: `${r.w} × ${r.h} m`.replaceAll('.', ','), thumb: `room:${r.id}`, place: { type: 'room', preset: r } })),
        { id: 's1', label: 'Escalier droit', thumb: 'stair:straight', place: { type: 'stair', shape: 'straight' } },
        { id: 's2', label: 'Escalier tournant', thumb: 'stair:quarter', place: { type: 'stair', shape: 'quarter' } },
        { id: 's3', label: 'Escalier en U', thumb: 'stair:half', place: { type: 'stair', shape: 'half' } },
      ],
    },
    {
      id: 'terrain', label: 'Terrain', icon: LandPlot, tiles: () => [
        // Parcelle
        { id: 'draw-plot', label: 'Parcelle libre', note: 'Glisser', sub: 'Parcelle', icon: SquareDashed, tool: 'plot' },
        { id: 'wrap-plot', label: 'Autour de la maison', note: 'Auto', sub: 'Parcelle', icon: Scan, run: () => { app.commit((p) => void wrapPlotAroundHouse(p)); app.select([{ kind: 'plot', id: 'plot' }]); } },
        ...PLOT_PRESETS.map((pl): Tile => ({ id: pl.id, label: pl.name, note: `${pl.w}×${pl.h} m`, sub: 'Parcelle', thumb: `plot:${pl.id}`, place: { type: 'plot', preset: pl } })),
        // Zones & Piscine
        { id: 'draw-pool', label: 'Piscine libre', note: 'Glisser', sub: 'Zones & Piscine', icon: Square, tool: 'zone', zoneSurface: 'water' },
        { id: 'draw-zone', label: 'Terrasse libre', note: 'Glisser', sub: 'Zones & Piscine', icon: Square, tool: 'zone', zoneSurface: 'wood-deck' },
        ...ZONE_PRESETS.map((z): Tile => ({ id: z.id, label: z.name, note: `${z.w}×${z.h} m`.replaceAll('.', ','), sub: 'Zones & Piscine', thumb: `zone:${z.id}`, place: { type: 'zone', preset: z } })),
        // Clôtures & Portails
        { id: 'low-wall', label: 'Murette', note: 'Glisser', sub: 'Clôtures & Portails', icon: BrickWall, tool: 'wall', wall: 'low-wall' },
        { id: 'fence', label: 'Clôture', note: 'Glisser', sub: 'Clôtures & Portails', icon: Fence, tool: 'wall', wall: 'fence' },
        { id: 'hedge', label: 'Haie', note: 'Glisser', sub: 'Clôtures & Portails', icon: Shrub, tool: 'wall', wall: 'hedge' },
        { id: 'fence-plot', label: 'Clôturer la parcelle', note: 'Auto', sub: 'Clôtures & Portails', icon: Fence, run: () => {
          if (!app.project.plot) return app.notify(t('Créez d’abord une parcelle.'), 'err');
          app.commit((p) => void fencePlotPerimeter(p, 'fence', app.drawStatus));
        } },
        ...openings(['gate', 'sliding-gate', 'wicket']).map((o): Tile => ({ ...o, sub: 'Clôtures & Portails' })),
        // Garage & Abris
        ...ANNEX_PRESETS.map((a): Tile => ({ id: a.id, label: a.name, note: `${a.w}×${a.h} m`.replaceAll('.', ','), sub: 'Garage & Abris', thumb: `annex:${a.id}`, place: { type: 'room', preset: a } })),
      ],
    },
    { id: 'garden', label: 'Jardin', icon: Trees, tiles: () => items('Jardin') },
    { id: 'doors', label: 'Portes', icon: DoorOpen, tiles: () => openings(['door', 'double-door', 'sliding-door', 'passage', 'entry-door', 'garage-door']) },
    { id: 'windows', label: 'Fenêtres', icon: AppWindow, tiles: () => openings(['window', 'french-window', 'bay-window']) },
    { id: 'mine', label: 'Mes meubles', icon: Package, tiles: () => [...mine(), ...items('Mes meubles')] },
    { id: 'living', label: 'Séjour', icon: Armchair, tiles: () => items('Séjour') },
    { id: 'kitchen', label: 'Cuisine', icon: CookingPot, tiles: () => items('Cuisine') },
    { id: 'bedroom', label: 'Chambre', icon: BedDouble, tiles: () => items('Chambre') },
    { id: 'bath', label: 'Bain', icon: Bath, tiles: () => items('Bain') },
    { id: 'office', label: 'Bureau', icon: Lamp, tiles: () => items('Bureau') },
    { id: 'elec', label: 'Électricité', icon: Plug, tiles: () => items('Électricité') },
    { id: 'tech', label: 'Technique', icon: Wrench, tiles: () => items('Technique') },
    {
      id: 'paint', label: 'Sols et couleurs', icon: PaintRoller, tiles: () => [
        ...MATERIALS.map((m): Tile => ({ id: m.id, label: m.label, sub: 'Intérieur', swatch: `url(${material(m.id)})`, place: { type: 'floor', material: m.id } })),
        ...ROOM_CHIPS.map((c): Tile => ({ id: c.code, label: c.name, sub: 'Intérieur', swatch: c.color, place: { type: 'color', color: c.color } })),
        ...OUTDOOR_SURFACES.filter((s) => s.id !== 'water').map((s): Tile => ({ id: `ext-${s.id}`, label: s.label, sub: 'Extérieur', swatch: `url(${material(s.id)})`, place: { type: 'outdoor-surface', surface: s.id } })),
      ],
    },
    {
      id: 'measure', label: 'Mesures', icon: Ruler, tiles: () => [
        { id: 'measure', label: 'Mesurer', icon: Ruler, tool: 'measure' },
        { id: 'dim', label: 'Ajouter une cote', icon: MoveHorizontal, tool: 'dim' },
        { id: 'note', label: 'Ajouter une note', icon: StickyNote, tool: 'note' },
        { id: 'detect', label: 'Détecter une pièce', icon: ScanSearch, tool: 'detect' },
        { id: 'layer', label: 'Photo de plan', icon: Layers, run: () => { app.selection = []; app.panel = 'props'; } },
      ],
    },
  ];
  let tab = $state('build');
  let sub = $state('all');
  let query = $state('');
  let thumbs = $state<Record<string, string>>({});
  let tilesEl = $state<HTMLDivElement | null>(null);
  let canLeft = $state(false);
  let canRight = $state(false);
  const allTiles = $derived(TABS.find((x) => x.id === tab)!.tiles());
  const subs = $derived([...new Set(allTiles.map((x) => x.sub).filter(Boolean) as string[])]);
  const plain = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').replaceAll('×', 'x').toLowerCase();
  const words = $derived(plain(query).split(/\s+/).filter(Boolean));
  /** La recherche porte sur tout le catalogue, sans accents ni ordre des mots : « ballon 200 », « ikea evier ». */
  const index = $derived.by(() => {
    if (!words.length) return [];
    return TABS.flatMap((x) => x.tiles().filter((y) => y.place).map((tile) => ({ tile, text: plain([t(tile.label), tile.note, tile.brand, tile.sub && t(tile.sub), t(x.label)].join(' ')) })));
  });
  const tiles = $derived(words.length ? index.filter((x) => words.every((w) => x.text.includes(w))).map((x) => x.tile) : allTiles.filter((x) => sub === 'all' || x.sub === sub));
  const samePlace = (a: Placement | null, b?: Placement) => !!a && !!b && JSON.stringify(a) === JSON.stringify(b);

  function selectTab(id: string) {
    tab = id;
    sub = 'all';
    query = '';
  }

  function updateScroll() {
    if (!tilesEl) return;
    canLeft = tilesEl.scrollLeft > 2;
    canRight = tilesEl.scrollLeft < tilesEl.scrollWidth - tilesEl.clientWidth - 2;
  }

  $effect(() => {
    void tab;
    void sub;
    void query;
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
    const wanted = tiles.flatMap((x): [string, ThumbSource?][] => (x.thumb ? [[x.thumb, x.source]] : []));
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

<section class="build" data-ui aria-label={t('Catalogue')}>
  <div class="main">
    <button class:on={app.tool === 'select' && !editor.placing} onclick={() => setTool('select')}><MousePointer2 size={22} />{t('Modifier')}</button>
    <button class="hammer" class:on={app.tool === 'erase'} onclick={() => setTool('erase')}><Hammer size={22} />{t('Supprimer')}</button>
  </div>
  <div class="cat">
    <div class="head">
    <div class="tabs" role="tablist" onwheel={wheelX}>
      {#each TABS as x}
        {@const Icon = x.icon}
        <button role="tab" aria-selected={!words.length && tab === x.id} onclick={() => selectTab(x.id)}><Icon size={16} />{t(x.label)}</button>
      {/each}
    </div>
      <label class="find">
        <Search size={14} />
        <input type="search" bind:value={query} placeholder={t('Chercher partout')} aria-label={t('Chercher partout')} />
      </label>
    </div>
    {#if words.length}
      <div class="subbar" role="status"><span class="count">{tiles.length ? `${tiles.length} ${t('articles')}` : t('Aucun article trouvé. Posez un « Article sur mesure » depuis Mes meubles.')}</span></div>
    {:else if subs.length > 0}
      <div class="subbar" onwheel={wheelX}>
        <button class="pill" aria-pressed={sub === 'all'} onclick={() => (sub = 'all')}>{t('Tout')}</button>
        {#each subs as s}
          <button class="pill" aria-pressed={sub === s} onclick={() => (sub = s)}>{t(s)}</button>
        {/each}
      </div>
    {/if}
    <div class="tiles-wrap">
      {#if canLeft || canRight}<button class="nav left" type="button" aria-label={t('Défiler à gauche')} disabled={!canLeft} onclick={() => scrollStrip(-1)}><ChevronLeft size={18} /></button>{/if}
      <div class="tiles" bind:this={tilesEl} onscroll={updateScroll} onwheel={wheelX}>
        {#each tiles as tile (tile.id)}
          {@const Icon = tile.icon}
          <div class="cell">
          <button class="tile" class:on={on(tile)} title={`${t(tile.label)}${tile.brand ? ` — ${tile.brand}` : ''}${tile.note ? ` (${tile.note})` : ''}`} onpointerdown={(e) => press(tile, e)} onclick={() => click(tile)}>
            <span class="pic" style={tile.swatch ? `background:${tile.swatch} center/cover` : ''}>
              {#if tile.thumb && thumbs[tile.thumb]}<img src={thumbs[tile.thumb]} alt="" draggable="false" />{:else if Icon}<Icon size={32} />{/if}
            </span>
            <b>{t(tile.label)}</b>
            {#if tile.note}<small>{t(tile.note)}</small>{/if}
          </button>
          {#if tile.mine}<button class="drop" title={t('Retirer de Mes meubles')} aria-label={`${t('Retirer de Mes meubles')} : ${tile.label}`} onclick={() => app.removeArticle(tile.id)}><X size={12} /></button>{/if}
          </div>
        {/each}
      </div>
      {#if canLeft || canRight}<button class="nav right" type="button" aria-label={t('Défiler à droite')} disabled={!canRight} onclick={() => scrollStrip(1)}><ChevronRight size={18} /></button>{/if}
    </div>
  </div>
</section>

<style>
  .build { grid-area: build; display: flex; min-width: 0; background: var(--panel); border-top: 1px solid var(--rule); }
  .main { display: grid; gap: 6px; flex: 0 0 auto; width: 104px; padding: 8px; border-right: 1px solid var(--rule); }
  .main button { display: grid; justify-items: center; align-content: center; gap: 2px; border: 1px solid var(--rule); border-radius: 7px; background: var(--panel); font-size: 13.5px; font-weight: 600; }
  .main button:hover { background: var(--panel-2); }
  .main button.on { background: var(--accent); border-color: var(--accent); color: var(--accent-ink); }
  .main .hammer.on { background: var(--st-demolish); border-color: var(--st-demolish); color: #fff; }
  .cat { flex: 1; min-width: 0; display: flex; flex-direction: column; }
  .head { display: flex; align-items: center; min-width: 0; padding-right: 8px; }
  .cell { position: relative; flex: 0 0 108px; display: grid; min-width: 0; }
  .drop { position: absolute; top: 4px; left: 4px; display: grid; place-items: center; width: 20px; height: 20px; padding: 0; border: 1px solid var(--rule); border-radius: 4px; background: var(--panel); color: var(--soft); }
  .drop:hover { color: var(--st-demolish); border-color: var(--st-demolish); }
  .count { display: flex; align-items: center; height: 24px; color: var(--soft); font-size: 12.5px; }
  .tabs { flex: 1; display: flex; gap: 2px; min-width: 0; padding: 6px 8px 2px; overflow-x: auto; scrollbar-width: none; }
  .tabs button { display: inline-flex; align-items: center; gap: 5px; height: 32px; padding: 0 8px; border: 0; border-radius: 6px; background: transparent; color: var(--soft); font-size: 14px; white-space: nowrap; }
  .tabs button:hover { background: var(--panel-2); color: var(--ink); }
  .tabs button[aria-selected='true'] { background: var(--ink); color: var(--panel); font-weight: 650; }
  .subbar { display: flex; align-items: center; gap: 4px; min-width: 0; padding: 2px 8px 3px; overflow-x: auto; scrollbar-width: none; }
  .pill { height: 24px; padding: 0 8px; border: 1px solid var(--rule); border-radius: 4px; background: var(--panel); color: var(--soft); font-size: 12px; font-weight: 550; white-space: nowrap; }
  .pill:hover { background: var(--panel-2); color: var(--ink); }
  .pill[aria-pressed='true'] { background: var(--ink); border-color: var(--ink); color: var(--panel); }
  .find { display: inline-flex; align-items: center; gap: 5px; flex: 0 0 auto; height: 30px; padding: 0 8px; border: 1px solid var(--rule); border-radius: 4px; background: var(--plan-sheet); color: var(--soft); }
  .find input { width: 108px; min-height: 0; height: 26px; padding: 0; border: 0; background: transparent; color: var(--ink); font-size: 13px; outline: none; }
  .find:focus-within { border-color: var(--accent); }
  .tiles-wrap { position: relative; flex: 1; display: flex; align-items: stretch; min-width: 0; min-height: 106px; }
  .tiles { flex: 1; display: flex; gap: 6px; min-width: 0; min-height: 0; padding: 5px 8px 6px; overflow-x: auto; overflow-y: hidden; }
  .nav { flex: 0 0 28px; display: grid; place-items: center; margin: 5px 0 8px; padding: 0; border: 1px solid var(--rule); border-radius: 7px; background: var(--panel); color: var(--ink); }
  .nav.left { margin-left: 6px; }
  .nav.right { margin-right: 6px; }
  .nav:hover:not(:disabled) { background: var(--panel-2); border-color: var(--accent); }
  .tile { position: relative; display: grid; grid-template-rows: 1fr auto; justify-items: center; gap: 2px; min-width: 0; padding: 3px 4px 4px; border: 1.5px solid var(--rule); border-radius: 8px; background: var(--plan-sheet); cursor: grab; touch-action: none; }
  .tile:hover { border-color: var(--accent); transform: translateY(-1px); }
  .tile.on { border-color: var(--accent); box-shadow: inset 0 0 0 1.5px var(--accent); }
  .pic { display: grid; place-items: center; width: 100%; height: 66px; overflow: hidden; border-radius: 5px; color: var(--soft); }
  .pic img { width: 100%; height: 100%; object-fit: contain; pointer-events: none; }
  b { max-width: 100%; overflow: hidden; font-size: 13px; font-weight: 600; line-height: 1.15; white-space: nowrap; text-overflow: ellipsis; }
  small { position: absolute; top: 5px; right: 6px; padding: 0 4px; font-size: 11px; color: var(--soft); background: color-mix(in srgb, var(--plan-sheet) 85%, transparent); border-radius: 3px; }
</style>
