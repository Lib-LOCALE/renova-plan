<script lang="ts" module>
  import type { Paper, SheetLook } from '../plan/sheet';
  import type { DrawStyle } from '../three/scene';

  /** Gardés d'une ouverture à l'autre. */
  const kept = $state({
    paper: 'a3' as Paper,
    scale: 'auto' as number | 'auto',
    look: 'atelier' as SheetLook,
    draw: 'color' as DrawStyle,
    before: true,
    site: false,
    after: true,
    facades: true,
    sections: true,
    off: [] as string[],
    on: [] as string[],
  });
</script>

<script lang="ts">
  import { Download, X } from '@lucide/svelte';
  import { onMount } from 'svelte';
  import type { Phase, Room } from '../model/types';
  import { visibleIn } from '../model/types';
  import { bakeSheet, buildSheets, PAPERS, SCALES, sheetsPdf, type Sheet } from '../plan/sheet';
  import type { View } from '../model/elevation';
  import { HouseScene } from '../three/scene';
  import { app } from '../state/app.svelte';
  import { i18n, t } from '../state/i18n.svelte';
  import { exportFile } from '../state/platform';

  let box: HTMLDialogElement;
  let stage: HTMLDivElement;
  let bench: HTMLDivElement;
  let scene: HouseScene | null = null;
  let noScene = $state(false);
  let ready = $state(false);
  let busy = $state(true);
  let saving = $state(false);
  let sheets = $state.raw<Sheet[]>([]);

  const WET = /cuisine|kitchen|bain|bath|douche|shower|wc|eau/i;
  const rooms = $derived(app.project.rooms.filter((r) => visibleIn(r.status, 'after')));
  // Cuisine et pièces d'eau d'abord : ce sont les murs que les artisans demandent.
  const picked = (r: Room) => kept.on.includes(r.id) || (WET.test(r.name) && !kept.off.includes(r.id));
  function toggle(r: Room) {
    const was = picked(r);
    kept.on = kept.on.filter((x) => x !== r.id);
    kept.off = kept.off.filter((x) => x !== r.id);
    if (was) kept.off.push(r.id);
    else kept.on.push(r.id);
  }

  function shot(v: View, ppm: number, draw: DrawStyle, phase: Phase): string {
    if (!scene) return 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
    return scene.elevation(v.project, { phase, mode: v.kind === 'wall' ? 'level' : 'exterior', level: v.level, cut: 1, hour: 11, season: 'summer', furniture: true, tint: false, shut: true }, v, ppm, draw);
  }

  function build() {
    const plans: Phase[] = [];
    for (const ph of ['before', 'site', 'after'] as const) if (kept[ph]) plans.push(ph);
    const made = buildSheets($state.snapshot(app.project) as typeof app.project, {
      paper: kept.paper,
      scale: kept.scale,
      look: kept.look,
      draw: kept.draw,
      plans,
      rooms: rooms.filter(picked).map((r) => r.id),
      roomsPhase: 'after',
      facades: kept.facades,
      sections: kept.sections,
      tr: t,
      date: new Date().toLocaleDateString(i18n.lang === 'fr' ? 'fr-FR' : 'en-GB'),
      shot,
    });
    sheets = made.map((s, i) => ({ ...s, svg: bakeSheet(s.svg, bench, `s${i}`) }));
    busy = false;
  }

  onMount(() => {
    box.showModal();
    try {
      scene = new HouseScene(stage);
    } catch {
      noScene = true;
    }
    ready = true;
    return () => scene?.dispose();
  });
  $effect(() => {
    JSON.stringify(kept);
    void app.project;
    if (!ready) return;
    busy = true;
    const timer = setTimeout(build, 80);
    return () => clearTimeout(timer);
  });

  async function save() {
    saving = true;
    try {
      const data = await sheetsPdf(sheets, kept.paper, app.project.name);
      const done = await exportFile(`${app.safeName} - ${t('planches')}.pdf`, data, 'application/pdf');
      if (done) app.notify(t('PDF enregistré'));
    } catch (e) {
      app.notify(`${t('Export impossible')} : ${e instanceof Error ? e.message : e}`, 'err');
    } finally {
      saving = false;
    }
  }
  const DRAWS: [DrawStyle, string][] = [['color', 'Couleur'], ['wash', 'Lavis'], ['line', 'Trait']];
</script>

<dialog bind:this={box} class="sheets" oncancel={(e) => { e.preventDefault(); app.dialog = null; }} aria-label={t('Plans à l’échelle')}>
  <aside>
    <div class="rowb"><h2>{t('Plans à l’échelle')}</h2><button class="icon" aria-label={t('Fermer')} onclick={() => (app.dialog = null)}><X size={16} /></button></div>
    <div class="grid2">
      <div class="field"><span>{t('Papier')}</span><div class="seg full">{#each ['a4', 'a3'] as const as v}<button aria-pressed={kept.paper === v} onclick={() => (kept.paper = v)}>{v.toUpperCase()}</button>{/each}</div></div>
      <label class="field"><span>{t('Échelle')}</span><select bind:value={kept.scale}><option value="auto">{t('Automatique')}</option>{#each SCALES as s}<option value={s}>1:{s}</option>{/each}</select></label>
    </div>
    <div class="field"><span>{t('Rendu des murs')}</span><div class="seg full">{#each DRAWS as [id, label]}<button aria-pressed={kept.draw === id} onclick={() => (kept.draw = id)}>{t(label)}</button>{/each}</div></div>
    <fieldset><legend>{t('Plans')}</legend>
      <label class="check"><input type="checkbox" bind:checked={kept.before} />{t('Avant travaux')}</label>
      <label class="check"><input type="checkbox" bind:checked={kept.site} />{t('Chantier')}</label>
      <label class="check"><input type="checkbox" bind:checked={kept.after} />{t('Après travaux')}</label>
    </fieldset>
    <fieldset><legend>{t('Élévations des murs')}</legend>
      {#each rooms as r (r.id)}<label class="check"><input type="checkbox" checked={picked(r)} onchange={() => toggle(r)} />{r.name}</label>{/each}
    </fieldset>
    <fieldset><legend>{t('Maison')}</legend>
      <label class="check"><input type="checkbox" bind:checked={kept.facades} />{t('Façades')}</label>
      <label class="check"><input type="checkbox" bind:checked={kept.sections} />{t('Coupes')}</label>
    </fieldset>
    <button class="btn primary save" disabled={busy || saving || !sheets.length} onclick={save}><Download size={17} />{t('Enregistrer en PDF')}</button>
  </aside>
  <div class="pages" class:busy aria-busy={busy}>
    {#if noScene}<p class="warn">{t('La 3D est indisponible : les élévations n’ont que leurs cotes.')}</p>{/if}
    {#each sheets as s, i (i)}
      <figure>
        <div class="page" style="aspect-ratio:{PAPERS[kept.paper].w}/{PAPERS[kept.paper].h}">{@html s.svg}</div>
        <figcaption><b>{i + 1}. {s.title}</b><span>1:{s.scale}{s.reduced ? ` · ${t('trop grand pour l’échelle demandée')}` : ''}</span></figcaption>
      </figure>
    {:else}
      {#if !busy}<p class="muted">{t('Cochez au moins un plan.')}</p>{/if}
    {/each}
  </div>
  <div class="stage" bind:this={stage}></div>
  <div class="bench" bind:this={bench}></div>
</dialog>

<style>
  .sheets { width: min(1500px, 96vw); max-width: none; height: 92vh; overflow: hidden; }
  .sheets[open] { display: grid; grid-template-columns: 290px minmax(0, 1fr); }
  aside { display: flex; flex-direction: column; gap: 14px; padding: 16px; overflow: auto; }
  h2 { margin: 0; font-size: 18px; }
  fieldset { margin: 0; padding: 0; border: 0; }
  legend { padding: 0; margin-bottom: 3px; font-size: 13.5px; color: var(--soft); }
  .save { position: sticky; bottom: 0; margin-top: auto; min-height: 42px; }
  .pages { display: grid; gap: 24px; align-content: start; padding: 24px; overflow: auto; background: var(--panel-2); transition: opacity 0.15s; }
  .pages.busy { opacity: 0.55; }
  figure { margin: 0 auto; width: min(100%, 1040px); }
  .page { background: #fff; box-shadow: 0 1px 3px rgb(20 32 48 / 0.22), 0 10px 28px rgb(20 32 48 / 0.12); }
  .page :global(svg) { display: block; }
  .page :global(text) { font-family: 'Hanken Grotesk Variable', sans-serif; }
  .page > :global(svg) { width: 100%; height: 100%; }
  figcaption { display: flex; justify-content: space-between; gap: 12px; margin-top: 7px; font-size: 13.5px; color: var(--soft); }
  figcaption b { color: var(--ink); font-weight: 600; }
  .warn { margin: 0; color: var(--mark); font-weight: 600; }
  .stage { position: fixed; left: -400px; top: 0; width: 160px; height: 120px; pointer-events: none; }
  .bench { position: fixed; left: -9999px; top: 0; width: 1000px; height: 700px; overflow: hidden; pointer-events: none; }
</style>
