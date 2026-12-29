<script lang="ts">
  import { Fence, FlipHorizontal2, Scissors } from '@lucide/svelte';
  import { catalogEntry, MATERIALS, OPENING_DEFAULTS, OUTDOOR_SURFACES, outdoorSurfaceInfo, ROOM_CHIPS, WALL_DEFAULTS } from '../model/catalog';
  import { fmtArea } from '../model/estimate';
  import { polygonArea } from '../model/geometry';
  import { fencePlotPerimeter } from '../model/ops';
  import { app } from '../state/app.svelte';
  import { editor, type ViewAdapter } from '../state/editor.svelte';
  import { t } from '../state/i18n.svelte';

  import Icon from './Icon.svelte';

  let { view }: { view: ViewAdapter } = $props();
  let picker = $state<null | 'floor' | 'color' | 'surface'>(null);
  let barWidth = $state(460);
  const ref = $derived(app.selection.length === 1 ? app.selection[0] : null);
  const room = $derived(ref?.kind === 'room' ? app.project.rooms.find((r) => r.id === ref.id) : undefined);
  const plot = $derived(ref?.kind === 'plot' ? app.project.plot : undefined);
  const zone = $derived(ref?.kind === 'zone' ? app.project.zones.find((z) => z.id === ref.id) : undefined);
  const item = $derived(ref?.kind === 'item' ? app.project.items.find((r) => r.id === ref.id) : undefined);
  const opening = $derived(ref?.kind === 'opening' ? app.project.openings.find((r) => r.id === ref.id) : undefined);
  const wall = $derived(ref?.kind === 'wall' ? app.project.walls.find((r) => r.id === ref.id) : undefined);
  const turnable = $derived(ref?.kind === 'item' || ref?.kind === 'stair');
  const title = $derived(
    room ? `${t(room.name)} · ${fmtArea(polygonArea(room.points))}`
    : plot ? `${t(plot.name ?? 'Parcelle')} · ${fmtArea(polygonArea(plot.points))}`
    : zone ? `${t(zone.name)} · ${fmtArea(polygonArea(zone.points))}`
    : item ? item.label || t(catalogEntry(item.kind).label)
    : opening ? t(OPENING_DEFAULTS[opening.kind].label)
    : wall ? t(WALL_DEFAULTS[wall.kind].label)
    : ref?.kind === 'stair' ? t('Escalier')
    : ref?.kind === 'dim' ? t('Cote')
    : ref?.kind === 'note' ? t('Note')
    : `${app.selection.length} ${t('éléments')}`,
  );
  const pos = $derived.by(() => {
    void editor.tick;
    const a = editor.anchor();
    if (!a || editor.placing || !view.host) return null;
    const p = view.toScreen(a.at, a.height);
    if (!p) return null;
    const r = view.host.getBoundingClientRect();
    const half = Math.min(barWidth / 2 + 8, r.width / 2);
    return { x: Math.max(half, Math.min(r.width - half, p.x)), y: Math.max(126, Math.min(r.height - app.drawerHeight - 34, p.y - 18)) };
  });
  $effect(() => {
    void ref?.id;
    picker = null;
  });
  const details = () => (app.panel = 'props');
  const flip = () => app.commit((p) => { const o = p.openings.find((x) => x.id === ref!.id)!; if (o.flip) o.hinge = !o.hinge; o.flip = !o.flip; });
</script>

{#if pos}
  <div class="bar" bind:clientWidth={barWidth} data-ui style={`left:${pos.x}px;top:${pos.y}px`} role="toolbar" aria-label={title}>
    {#if picker === 'floor' && room}
      <div class="pick">{#each MATERIALS as m}<button class:on={room.material === m.id} title={t(m.label)} aria-label={t(m.label)} style={`background:${m.color}`} onclick={() => app.commit((p) => (p.rooms.find((r) => r.id === room.id)!.material = m.id))}></button>{/each}</div>
    {:else if picker === 'color' && room}
      <div class="pick">{#each ROOM_CHIPS as c}<button class:on={room.color === c.color} title={c.name} aria-label={c.name} style={`background:${c.color}`} onclick={() => app.commit((p) => (p.rooms.find((r) => r.id === room.id)!.color = c.color))}></button>{/each}</div>
    {:else if picker === 'surface' && plot}
      <div class="pick">{#each OUTDOOR_SURFACES.filter((s) => s.id !== 'water') as s}<button class:on={plot.surface === s.id} title={t(s.label)} aria-label={t(s.label)} style={`background:${s.color}`} onclick={() => app.commit((p) => { if (p.plot) p.plot.surface = s.id; })}></button>{/each}</div>
    {:else if picker === 'surface' && zone}
      <div class="pick">{#each OUTDOOR_SURFACES as s}<button class:on={zone.surface === s.id} title={t(s.label)} aria-label={t(s.label)} style={`background:${s.color}`} onclick={() => app.commit((p) => { const z = p.zones.find((x) => x.id === zone.id); if (z) { z.surface = s.id; if (s.id === 'water' && !z.depth) z.depth = 1.5; } })}></button>{/each}</div>
    {/if}
    <div class="row">
      <b>{title}</b>
      {#if turnable}<button title={t('Tourner')} aria-label={t('Tourner')} onclick={() => editor.rotateSelection()}><Icon name="rotate" /></button>{/if}
      {#if opening}<button title={t('Retourner')} aria-label={t('Retourner')} onclick={flip}><FlipHorizontal2 size={20} /></button>{/if}
      {#if wall}<button title={t('Couper un mur')} aria-label={t('Couper un mur')} onclick={() => app.setTool('split')}><Scissors size={20} /></button>{/if}
      {#if room}
        <button title={t('Sol')} aria-label={t('Sol')} aria-pressed={picker === 'floor'} onclick={() => (picker = picker === 'floor' ? null : 'floor')}><i style={`background:${MATERIALS.find((m) => m.id === room.material)?.color}`}></i></button>
        <button title={t('Couleur')} aria-label={t('Couleur')} aria-pressed={picker === 'color'} onclick={() => (picker = picker === 'color' ? null : 'color')}><i style={`background:${room.color}`}></i></button>
      {/if}
      {#if plot}
        <button title={t('Sol')} aria-label={t('Sol')} aria-pressed={picker === 'surface'} onclick={() => (picker = picker === 'surface' ? null : 'surface')}><i style={`background:${outdoorSurfaceInfo(plot.surface).color}`}></i></button>
        <button title={t('Clôturer')} aria-label={t('Clôturer')} onclick={() => app.commit((p) => void fencePlotPerimeter(p, 'fence', app.drawStatus))}><Fence size={20} /></button>
      {/if}
      {#if zone}
        <button title={t('Sol')} aria-label={t('Sol')} aria-pressed={picker === 'surface'} onclick={() => (picker = picker === 'surface' ? null : 'surface')}><i style={`background:${outdoorSurfaceInfo(zone.surface).color}`}></i></button>
      {/if}
      {#if ref?.kind !== 'dim' && ref?.kind !== 'note' && ref?.kind !== 'plot'}<button title={t('Copier')} aria-label={t('Copier')} onclick={() => app.duplicateSelection()}><Icon name="copy" /></button>{/if}
      <button title={t('Détails')} aria-label={t('Détails')} onclick={details}><Icon name="details" /></button>
      <button class="danger" title={t('Supprimer')} aria-label={t('Supprimer')} onclick={() => editor.eraseSelection()}><Icon name="trash" /></button>
    </div>
  </div>
{/if}

<style>
  .bar { position: absolute; z-index: 11; display: grid; gap: 6px; justify-items: center; transform: translate(-50%, -100%); pointer-events: none; }
  .row, .pick { position: relative; pointer-events: auto; display: flex; align-items: center; gap: 1px; padding: 4px; border-radius: 12px; box-shadow: var(--isle); }
  .row { color: var(--bar-ink); background: var(--bar); }
  .row::after { content: ''; position: absolute; left: 50%; bottom: -5px; width: 12px; height: 12px; background: var(--bar); border-radius: 0 0 3px 0; transform: translateX(-50%) rotate(45deg); pointer-events: none; }
  .pick { background: var(--panel); }
  b { max-width: 240px; padding: 0 8px 0 11px; overflow: hidden; font-size: 14px; font-weight: 650; white-space: nowrap; text-overflow: ellipsis; }
  .row button { display: grid; place-items: center; width: 34px; height: 34px; padding: 0; border: 0; border-radius: 9px; background: transparent; color: inherit; }
  .row button:hover, .row button[aria-pressed='true'] { background: var(--bar-2); }
  .row button:focus-visible { outline-color: var(--bar-ink); }
  .row .danger:hover { background: var(--st-demolish); color: #fff; }
  i { width: 18px; height: 18px; border: 2px solid var(--bar-ink); border-radius: 50%; }
  .pick button { width: 30px; height: 30px; border: 2px solid transparent; border-radius: 8px; }
  .pick button.on { border-color: var(--ink); }
</style>
