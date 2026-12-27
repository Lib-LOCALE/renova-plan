<script lang="ts">
  import { Check, ImagePlus, Plus, Search, TriangleAlert } from '@lucide/svelte';
  import { catalogEntry } from '../model/catalog';
  import { fmtArea } from '../model/estimate';
  import { polygonArea, wallLength } from '../model/geometry';
  import { fmtHour, hedgeFacts, hedgesOf, isEvergreen, lighting, MAX_STRETCH, moments, sunAt, treeFacts, treesOf, type Compass } from '../model/sun';
  import type { Item, Status } from '../model/types';
  import { app } from '../state/app.svelte';
  import { editor } from '../state/editor.svelte';
  import { t } from '../state/i18n.svelte';
  import { applyParcel, findParcel } from '../state/ign';
  import Num from './Num.svelte';

  const SIDES: Record<Compass, string> = { N: 'la limite Nord', E: 'la limite Est', S: 'la limite Sud', O: 'la limite Ouest' };
  const FACADES: Record<Compass, string> = { N: 'Façade Nord', E: 'Façade Est', S: 'Façade Sud', O: 'Façade Ouest' };
  const KEEP: { id: Status; label: string }[] = [{ id: 'existing', label: 'À garder' }, { id: 'demolish', label: 'À abattre' }, { id: 'new', label: 'À planter' }];
  const p = $derived(app.project);
  const plot = $derived(p.plot && p.plot.points.length >= 3 ? p.plot : null);
  const trees = $derived(treesOf(p, app.phase));
  const hedges = $derived(hedgesOf(p, app.phase));
  const chosen = $derived(app.selection.length === 1 ? app.selection[0].id : null);
  const tree = $derived(trees.find((i) => i.id === chosen) ?? (hedges.some((w) => w.id === chosen) ? undefined : trees[0]));
  const hedge = $derived(tree ? undefined : (hedges.find((w) => w.id === chosen) ?? hedges[0]));
  const info = $derived(tree ? treeFacts(p, app.phase, tree) : hedge ? hedgeFacts(p, app.phase, hedge) : null);
  const sun = $derived(sunAt(p, app.season, app.hour));
  const mom = $derived(moments(p, app.season));
  const rows = $derived([{ label: 'Matin', h: mom.morning }, { label: 'Midi', h: mom.noon }, { label: 'Soir', h: mom.evening }].map((r) => ({ ...r, lit: lighting(p, app.phase, app.season, r.h) })));
  /** Deux arbres du même type se distinguent par un numéro. */
  const nameOf = (i: Item) => {
    if (i.label) return i.label;
    const same = trees.filter((q) => q.kind === i.kind && !q.label);
    return t(catalogEntry(i.kind).label) + (same.length > 1 ? ` ${same.indexOf(i) + 1}` : '');
  };
  const m = (v: number) => `${v.toFixed(1).replace('.', ',')} m`;
  const set = (f: (i: Item) => void) => app.commit((q) => f(q.items.find((i) => i.id === tree!.id)!));

  let address = $state('');
  let searching = $state(false);
  async function search(e: SubmitEvent) {
    e.preventDefault();
    const asked = address.trim();
    if (!asked || searching) return;
    searching = true;
    const project = app.project.name;
    try {
      const found = await findParcel(asked);
      if (!found) return app.notify(t('Aucune parcelle trouvée à cette adresse.'), 'err');
      if (app.project.name !== project) return;
      app.commit((q) => applyParcel(q, found));
      app.fitTick++;
      app.notify(`${t('Parcelle')} ${found.name} · ${found.city}`);
    } catch {
      app.notify(t('Le service de l’IGN ne répond pas. Dessinez la parcelle à la main ou réessayez.'), 'err');
    } finally {
      searching = false;
    }
  }
</script>

<div class="wrap">
  <section class="stack">
    <form onsubmit={search}>
      <label class="field"><span>{t('Trouver ma parcelle (facultatif)')}</span><input type="text" bind:value={address} placeholder={t('Adresse')} autocomplete="off" /></label>
      <button class="btn" disabled={searching || !address.trim()} aria-label={t('Chercher la parcelle')}><Search size={16} />{searching ? '…' : t('Chercher')}</button>
    </form>
    <p class="muted fine">{t('L’adresse est envoyée à l’IGN, seulement quand vous cherchez.')}</p>
    {#if plot}<div class="rowb"><span class="muted">{t(plot.name ?? 'Parcelle')}</span><b class="num">{fmtArea(polygonArea(plot.points))}</b></div>{/if}
    <div class="low">
      <Num label={t('Nord')} mode="raw" unit="°" min={-360} max={360} value={p.north} onchange={(v) => app.commit((q) => (q.north = v))} />
      <button class="btn" onclick={() => app.importPlan()}><ImagePlus size={16} />{t('Importer un plan')}</button>
    </div>
  </section>

  <section class="stack">
    <div class="rowb"><h2>{t('Arbres et haies')}</h2><button class="btn" onclick={(e) => { e.currentTarget.blur(); editor.startPlacing({ type: 'item', kind: 'ext-arbre' }); }}><Plus size={15} />{t('Arbre')}</button></div>
    {#if trees.length + hedges.length > 1}
      <div class="chips" role="group" aria-label={t('Arbres et haies')}>
        {#each trees as i (i.id)}<button aria-pressed={tree?.id === i.id} onclick={() => app.select([{ kind: 'item', id: i.id }])}>{nameOf(i)}</button>{/each}
        {#each hedges as w (w.id)}<button aria-pressed={hedge?.id === w.id} onclick={() => app.select([{ kind: 'wall', id: w.id }])}>{t('Haie')}</button>{/each}
      </div>
    {/if}
    {#if info}
      {#if tree}
        <div class="who"><input aria-label={t('Nom de l’arbre')} value={nameOf(tree)} onchange={(e) => { const v = e.currentTarget.value.trim(); set((i) => (i.label = v || undefined)); }} /><span class="muted">{isEvergreen(tree.kind) ? t('Persistant') : t('Caduc')}</span></div>
        <div class="seg full" role="group" aria-label={t('État chantier')}>{#each KEEP as s}<button aria-pressed={tree.status === s.id} onclick={() => set((i) => (i.status = s.id))}>{t(s.label)}</button>{/each}</div>
        <div class="grid2">
          <Num label={t('Hauteur')} min={0.1} max={40} value={tree.h} onchange={(v) => set((i) => (i.h = v))} />
          <Num label={t('Couronne')} min={0.1} max={30} value={tree.w} onchange={(v) => set((i) => (i.w = i.d = v))} />
        </div>
      {:else if hedge}
        <div class="who"><b>{t('Haie')}</b><span class="muted">{m(info.height)} × {m(wallLength(hedge))}</span></div>
      {/if}
      <dl class="grid2">
        <div><dt>{t('Jusqu’à la façade')}</dt><dd>{info.facade === null ? '—' : m(info.facade)}</dd></div>
        <div><dt>{t('Ombre')} ({fmtHour(app.hour)})</dt><dd>{sun.stretch >= MAX_STRETCH ? '> ' : ''}{m(info.height * sun.stretch)}</dd></div>
      </dl>
      {#if info.outside}
        <p class="rule warn"><TriangleAlert size={17} /><span>{t('Planté hors de la parcelle.')}</span></p>
      {:else if info.limit}
        <p class="rule" class:warn={!info.ok}>{#if info.ok}<Check size={17} />{:else}<TriangleAlert size={17} />{/if}<span><b>{t('À')} {m(info.limit.distance)} {t('de')} {t(SIDES[info.limit.side])}</b> : {info.ok ? t('distance respectée.') : t('trop près, à vérifier.')} {t(info.required === 2 ? 'Code civil : 2 m au moins au-dessus de 2 m de haut, sauf règle locale.' : 'Code civil : 0,5 m au moins jusqu’à 2 m de haut, sauf règle locale.')}</span></p>
      {:else}
        <p class="muted">{t('Ajoutez une parcelle pour contrôler la distance aux voisins.')}</p>
      {/if}
    {:else}
      <p class="muted">{t('Posez un arbre pour voir son ombre et sa distance aux voisins.')}</p>
    {/if}
  </section>

  <section class="stack tight">
    <h2>{t('Ce que le soleil éclaire')}</h2>
    {#each rows as r}<button class="lit" onclick={() => (app.hour = r.h)}><span>{t(r.label)} · {fmtHour(r.h)}</span><b>{'facade' in r.lit ? t(FACADES[r.lit.facade]) : `${nameOf(r.lit.tree)} ${t('ombrage')} ${t(r.lit.zone)}`}</b></button>{/each}
  </section>
</div>

<style>
  .wrap { display: grid; gap: 14px; padding: 4px 16px 16px; }
  section + section { padding-top: 14px; border-top: 1px solid var(--rule); }
  form { display: grid; grid-template-columns: 1fr auto; align-items: end; gap: 8px; }
  .fine { margin-top: -4px; font-size: 12.5px; }
  .low { display: grid; grid-template-columns: 104px 1fr; align-items: end; gap: 8px; }
  .chips { display: flex; flex-wrap: wrap; gap: 5px; }
  .chips button { min-height: 32px; padding: 0 11px; border: 1px solid var(--rule); border-radius: 16px; background: var(--panel); font-size: 13.5px; }
  .chips button:hover { background: var(--panel-2); }
  .chips button[aria-pressed='true'] { border-color: var(--on); background: var(--on); color: var(--on-ink); }
  .who { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
  .who input { flex: 1; margin-left: -8px; border-color: transparent; background: transparent; font-size: 16px; font-weight: 650; }
  .who input:hover, .who input:focus { background: var(--panel-2); }
  dl { margin: 0; }
  dt { color: var(--soft); font-size: 13.5px; }
  dd { margin: 0; font-size: 16px; font-weight: 650; font-variant-numeric: tabular-nums; }
  .rule { display: flex; gap: 8px; padding: 10px 11px; border-radius: 10px; color: var(--ink); background: color-mix(in srgb, var(--st-new) 11%, var(--panel)); font-size: 13.5px; }
  .rule :global(svg) { flex: none; margin-top: 1px; color: var(--st-new); }
  .rule.warn { background: color-mix(in srgb, var(--mark) 11%, var(--panel)); }
  .rule.warn :global(svg) { color: var(--mark); }
  .tight { gap: 2px; }
  .lit { display: flex; justify-content: space-between; gap: 12px; margin: 0 -8px; padding: 7px 8px; border: 0; border-radius: 8px; background: transparent; text-align: left; }
  .lit:hover { background: var(--panel-2); }
  .lit span { flex: none; color: var(--soft); font-variant-numeric: tabular-nums; }
  .lit b { font-weight: 600; text-align: right; }
</style>
