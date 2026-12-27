<svelte:options namespace="svg" />

<script lang="ts">
  import { daylight, dialCircle, fmtHour, isEvergreen, planDir, sunAt, treeFacts, treesOf } from '../model/sun';
  import type { Pt } from '../model/types';
  import { app } from '../state/app.svelte';
  import { t } from '../state/i18n.svelte';
  import type { ViewAdapter } from '../state/editor.svelte';

  let { k, view }: { k: number; view: ViewAdapter } = $props();
  const p = $derived(app.project);
  const dial = $derived(dialCircle(p));
  const sun = $derived(sunAt(p, app.season, app.hour));
  const day = $derived(daylight(p, app.season));
  const on = (dir: Pt, r: number): Pt => ({ x: dial.c.x + dir.x * r, y: dial.c.y + dir.y * r });
  const at = (azimuth: number, r: number) => on(planDir(p, azimuth), r);
  const px = $derived(1 / k);
  const arc = $derived(
    Array.from({ length: 241 }, (_, i) => on(sunAt(p, app.season, day.rise + ((day.set - day.rise) * i) / 240).dir, dial.r))
      .map((q, i) => `${i ? 'L' : 'M'}${q.x.toFixed(3)} ${q.y.toFixed(3)}`)
      .join(''),
  );
  const disc = $derived(on(sun.dir, dial.r));
  const rise = $derived(on(sunAt(p, app.season, day.rise).dir, dial.r + 26 * px));
  const set = $derived(on(sunAt(p, app.season, day.set).dir, dial.r + 26 * px));
  const trees = $derived(treesOf(p, app.phase));
  const picked = $derived(trees.find((i) => app.selection.length === 1 && app.selection[0].id === i.id));
  const limit = $derived(picked ? treeFacts(p, app.phase, picked) : null);
  const LETTERS = [{ id: 'N', a: 0 }, { id: 'E', a: 90 }, { id: 'S', a: 180 }, { id: 'O', a: 270 }];

  /** Le disque se glisse le long de l'arc : on prend l'heure dont la direction est la plus proche. */
  function drag(e: PointerEvent) {
    e.stopPropagation();
    e.preventDefault();
    const move = (m: PointerEvent) => {
      const q = view.toWorld(m.clientX, m.clientY);
      if (!q) return;
      const l = Math.hypot(q.x - dial.c.x, q.y - dial.c.y) || 1;
      let best = app.hour;
      let score = -2;
      for (let h = day.rise; h <= day.set; h += 0.05) {
        const { dir } = sunAt(p, app.season, h);
        const s = (dir.x * (q.x - dial.c.x) + dir.y * (q.y - dial.c.y)) / l;
        if (s > score) [score, best] = [s, h];
      }
      app.hour = best;
    };
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  }
</script>

<g class="dial">
  {#if p.plot}<polygon class="edge" points={p.plot.points.map((q) => `${q.x},${q.y}`).join(' ')} />{/if}
  {#each trees as i (i.id)}<circle class="leaf" class:bare={app.season === 'winter' && !isEvergreen(i.kind)} cx={i.x} cy={i.y} r={Math.min(i.w, i.d) * 0.48} />{/each}
  <circle class="ring" cx={dial.c.x} cy={dial.c.y} r={dial.r} />
  {#each Array.from({ length: 24 }, (_, i) => i * 15) as a (a)}
    {@const q = at(a, dial.r - (a % 45 ? 5 : 9) * px)}
    {@const z = at(a, dial.r + (a % 45 ? 3 : 6) * px)}
    <line class="tick" x1={q.x} y1={q.y} x2={z.x} y2={z.y} />
  {/each}
  {#each LETTERS as l (l.id)}
    {@const q = at(l.a, dial.r + 27 * px)}
    <text class="letter" class:south={l.id === 'S'} x={q.x} y={q.y} font-size={16 * px}>{t(l.id)}</text>
  {/each}
  <path class="north" transform={`translate(${at(0, dial.r + 11 * px).x} ${at(0, dial.r + 11 * px).y}) rotate(${p.north}) scale(${px})`} d="M0 -6L6 5H-6Z" />
  <path class="arc" d={arc} />
  <text class="hour" x={rise.x} y={rise.y} font-size={13 * px}>{fmtHour(day.rise)}</text>
  <text class="hour" x={set.x} y={set.y} font-size={13 * px}>{fmtHour(day.set)}</text>
  <line class="ray" x1={disc.x} y1={disc.y} x2={dial.c.x} y2={dial.c.y} />
  {#if picked && limit?.limit}
    {@const l = limit.limit}
    <g class={limit.ok ? 'ok' : 'warn'}>
      <circle class="sel" cx={picked.x} cy={picked.y} r={Math.min(picked.w, picked.d) / 2 + 6 * px} />
      <line class="gap" x1={l.from.x} y1={l.from.y} x2={l.to.x} y2={l.to.y} />
      <text class="gapt" x={(l.from.x + l.to.x) / 2} y={(l.from.y + l.to.y) / 2 - 9 * px} font-size={13 * px}>{l.distance.toFixed(1).replace('.', ',')} m</text>
    </g>
  {/if}
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <g class="sun" onpointerdown={drag}>
    <circle class="halo" cx={disc.x} cy={disc.y} r={19 * px} />
    <circle class="core" cx={disc.x} cy={disc.y} r={9.5 * px} />
  </g>
</g>

<style>
  .dial { pointer-events: none; }
  .dial :is(circle, line, path, polygon) { vector-effect: non-scaling-stroke; }
  .edge { fill: none; stroke: var(--plan-ink); stroke-width: 2px; stroke-dasharray: 14 5 3 5; }
  .leaf { fill: #5c9a4f; fill-opacity: 0.42; stroke: #35692d; stroke-width: 1.5px; }
  .leaf.bare { fill-opacity: 0.08; stroke-dasharray: 4 4; }
  .ring { fill: none; stroke: var(--plan-soft); stroke-width: 1px; opacity: 0.35; }
  .tick { stroke: var(--plan-soft); stroke-width: 1px; opacity: 0.6; }
  text { font-weight: 700; text-anchor: middle; dominant-baseline: central; fill: var(--plan-ink); paint-order: stroke; stroke: var(--plan-sheet); stroke-width: 3px; stroke-linejoin: round; vector-effect: non-scaling-stroke; font-variant-numeric: tabular-nums; }
  .letter.south, .hour { fill: var(--sun); }
  .north { fill: var(--accent); }
  .arc { fill: none; stroke: var(--sun-arc); stroke-width: 4px; stroke-linecap: round; }
  .ray { stroke: var(--sun-arc); stroke-width: 1.5px; stroke-dasharray: 6 6; opacity: 0.6; }
  .sun { pointer-events: all; cursor: grab; }
  .halo { fill: var(--sun-arc); fill-opacity: 0.25; stroke: var(--sun-arc); stroke-width: 1.5px; }
  .core { fill: var(--sun-arc); }
  .sel, .gap { fill: none; stroke: currentColor; stroke-width: 2px; }
  .sel { stroke-dasharray: 5 4; }
  .gapt { fill: currentColor; }
  .ok { color: var(--st-new); }
  .warn { color: var(--st-demolish); }
</style>
