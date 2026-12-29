<script lang="ts">
  import { Download, FilePlus2, Plus, Trash2 } from '@lucide/svelte';
  import { computeEstimate, fmtEur, lotKey, setLinePrice, type EstimateLine } from '../model/estimate';
  import type { Funding, Project, WorkItem, WorkState } from '../model/types';
  import { uid } from '../model/types';
  import { app } from '../state/app.svelte';
  import { t } from '../state/i18n.svelte';
  import Num from './Num.svelte';

  const FUNDING: { id: Funding; label: string; color: string }[] = [
    { id: 'eco-ptz', label: 'Éco-PTZ', color: 'var(--st-new)' },
    { id: 'aid', label: 'Aides', color: '#62b7d3' },
    { id: 'bank', label: 'Prêt banque', color: 'var(--accent)' },
    { id: 'cash', label: 'Apport', color: '#f2a65a' },
    { id: 'none', label: 'À affecter', color: 'var(--rule)' },
  ];
  const STATES: { id: WorkState; label: string }[] = [
    { id: 'idea', label: 'À chiffrer' },
    { id: 'quote', label: 'Devis reçu' },
    { id: 'signed', label: 'Signé' },
    { id: 'done', label: 'Fait' },
  ];
  const e = $derived(computeEstimate(app.project));
  const set = (id: string, f: (w: WorkItem) => void) => app.commit((p) => f(p.works.find((x) => x.id === id)!));
  let openId = $state<string | null>(null);
  let openLine = $state<string | null>(null);
  const RATES = [0, 5.5, 10, 20];
  const lots = $derived([...new Set(e.lines.map((l) => l.lot))].map((lot) => ({ lot, lines: e.lines.filter((l) => l.lot === lot) })));
  const setB = (f: (b: Project['budget']) => void) => app.commit((p) => f(p.budget));
  const pct = (v: number) => `${String(v).replace('.', ',')} %`;

  /** Le devis reprend la ligne du métré, qui sort alors du total. */
  function convert(l: EstimateLine) {
    const id = uid('p');
    app.commit((p) => {
      p.works.push({ id, lot: t(l.lot), label: t(l.label), amount: Math.round(l.total), rge: false, artisan: '', funding: 'none', state: 'idea', vat: l.vat, covers: l.key });
    });
    openId = id;
    openLine = null;
  }
  /** Un lot du métré nommé à l'identique est aussitôt remplacé par le devis. */
  function setLot(w: WorkItem, lot: string) {
    w.lot = lot;
    const same = lots.find((g) => t(g.lot).toLowerCase() === lot.trim().toLowerCase());
    if (same && !w.covers) w.covers = lotKey(same.lot);
  }

  function add() {
    const id = uid('p');
    app.commit((p) => void p.works.push({ id, lot: t('Divers'), label: t('Nouveau poste'), amount: 0, rge: false, artisan: '', funding: 'none', state: 'idea' }));
    openId = id;
  }
</script>

<div class="bud stack">
  <section class="stack">
    <div class="sum"><span>{app.project.works.length ? t('Total TTC') : t('Estimation du plan, TTC')}</span><b class="num">{fmtEur(e.total)}</b></div>
    {#if e.total > 0}
      <dl>
        {#if e.works > 0 && e.planned > 0}
          <div><dt>{t('Devis et postes')}</dt><dd class="num">{fmtEur(e.works)}</dd></div>
          <div><dt>{t('Métré sans devis')}</dt><dd class="num">{fmtEur(e.planned)}</dd></div>
        {/if}
        <div><dt>{t('Hors taxes')}</dt><dd class="num">{fmtEur(e.total - e.tax)}</dd></div>
        {#each e.byVat as v}<div><dt>{t('TVA')} {pct(v.rate)}</dt><dd class="num">{fmtEur(v.tax)}</dd></div>{/each}
      </dl>
    {/if}
    {#if e.works > 0}
      <div class="bar" role="img" aria-label={t('Répartition du financement')}>
        {#each FUNDING as f}{#if e.byFunding[f.id] > 0}<i style={`flex:${e.byFunding[f.id]};background:${f.color}`} title={`${t(f.label)} : ${fmtEur(e.byFunding[f.id])}`}></i>{/if}{/each}
      </div>
      <dl>
        {#each FUNDING as f}{#if e.byFunding[f.id] > 0}<div><dt><i style={`background:${f.color}`}></i>{t(f.label)}</dt><dd class="num">{fmtEur(e.byFunding[f.id])}</dd></div>{/if}{/each}
        <div class="sep"><dt>{t('Dont entreprises RGE')}</dt><dd class="num">{fmtEur(e.rge)}</dd></div>
      </dl>
    {/if}
  </section>

  <section class="stack">
    <div class="rowb"><h2>{t('Postes de travaux')}</h2><button class="btn" onclick={add}><Plus size={14} />{t('Ajouter')}</button></div>
    {#if !app.project.works.length}<p class="muted">{t('Ajoutez vos devis ici, ou partez d’une ligne du métré ci-dessous.')}</p>{/if}
    <ul>
      {#each app.project.works as w (w.id)}
        <li class:open={openId === w.id}>
          <button class="line" aria-expanded={openId === w.id} onclick={() => (openId = openId === w.id ? null : w.id)}>
            <span><b>{w.label}</b><small>{w.lot}{w.artisan ? ` · ${w.artisan}` : ''}{w.rge ? ' · RGE' : ''}</small></span>
            <span class="num amt">{fmtEur(w.amount)}<small>{t(STATES.find((s) => s.id === w.state)!.label)}</small></span>
          </button>
          {#if openId === w.id}
            <div class="edit stack">
              <label class="field"><span>{t('Intitulé')}</span><input type="text" value={w.label} onchange={(ev) => { const v = ev.currentTarget.value; set(w.id, (x) => (x.label = v)); }} /></label>
              <div class="grid2">
                <label class="field"><span>{t('Lot')}</span><input type="text" value={w.lot} onchange={(ev) => { const v = ev.currentTarget.value; set(w.id, (x) => setLot(x, v)); }} /></label>
                <label class="field"><span>{t('Montant TTC')}</span><input type="number" min="0" value={w.amount} onchange={(ev) => { const v = +ev.currentTarget.value; set(w.id, (x) => (x.amount = Math.max(0, v))); }} /></label>
                <label class="field"><span>{t('Financement')}</span><select value={w.funding} onchange={(ev) => { const v = ev.currentTarget.value as Funding; set(w.id, (x) => (x.funding = v)); }}>{#each FUNDING as f}<option value={f.id}>{t(f.label)}</option>{/each}</select></label>
                <label class="field"><span>{t('Avancement')}</span><select value={w.state} onchange={(ev) => { const v = ev.currentTarget.value as WorkState; set(w.id, (x) => (x.state = v)); }}>{#each STATES as s}<option value={s.id}>{t(s.label)}</option>{/each}</select></label>
              </div>
              <div class="grid2">
                <label class="field"><span>{t('TVA comprise')}</span><select value={w.vat ?? app.project.budget.vat} onchange={(ev) => { const v = +ev.currentTarget.value; set(w.id, (x) => (x.vat = v)); }}>{#each RATES as r}<option value={r}>{pct(r)}</option>{/each}</select></label>
                <label class="field"><span>{t('Remplace le métré')}</span><select value={w.covers ?? ''} onchange={(ev) => { const v = ev.currentTarget.value; set(w.id, (x) => (x.covers = v || undefined)); }}>
                  <option value="">{t('Rien')}</option>
                  {#each lots as g}<optgroup label={t(g.lot)}><option value={lotKey(g.lot)}>{t('Tout le lot')} {t(g.lot)}</option>{#each g.lines as l}<option value={l.key}>{t(l.label)}</option>{/each}</optgroup>{/each}
                </select></label>
              </div>
              <label class="field"><span>{t('Artisan')}</span><input type="text" value={w.artisan} onchange={(ev) => { const v = ev.currentTarget.value; set(w.id, (x) => (x.artisan = v)); }} /></label>
              <div class="rowb">
                <label class="check"><input type="checkbox" checked={w.rge} onchange={(ev) => { const v = ev.currentTarget.checked; set(w.id, (x) => (x.rge = v)); }} />{t('Entreprise RGE exigée')}</label>
                <button class="icon" title={t('Supprimer')} aria-label={t('Supprimer')} onclick={() => app.commit((p) => (p.works = p.works.filter((x) => x.id !== w.id)))}><Trash2 size={15} /></button>
              </div>
            </div>
          {/if}
        </li>
      {/each}
    </ul>
  </section>

  <section class="stack">
    <div class="rowb"><h2>{t('Métré du plan')}</h2><span class="num muted">{fmtEur(e.metered)}</span></div>
    <div class="grid2">
      <Num label={t('Chutes sur les sols')} mode="raw" unit="%" max={50} value={app.project.budget.waste} onchange={(v) => setB((b) => (b.waste = v))} />
      <label class="field"><span>{t('TVA des travaux')}</span><select value={app.project.budget.vat} onchange={(ev) => { const v = +ev.currentTarget.value; setB((b) => (b.vat = v)); }}>{#each RATES as r}<option value={r}>{pct(r)}</option>{/each}</select></label>
    </div>
    {#if app.project.works.length}<label class="check"><input type="checkbox" checked={app.project.budget.plan} onchange={(ev) => { const v = ev.currentTarget.checked; setB((b) => (b.plan = v)); }} />{t('Ajouter au total ce qui n’a pas de devis')}</label>{/if}
    {#each lots as g (g.lot)}
      <h3><span>{t(g.lot)}</span><span class="num">{fmtEur(g.lines.reduce((s, l) => s + l.total, 0))}</span></h3>
      <ul>
        {#each g.lines as l (l.key)}
          <li class:covered={l.covered}>
            <button class="line" aria-expanded={openLine === l.key} onclick={() => (openLine = openLine === l.key ? null : l.key)}>
              <span><b>{t(l.label)}</b><small>{l.quantity.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} {l.unit}{l.covered ? ` · ${t('remplacé par un devis')}` : ''}</small></span>
              <span class="num amt">{fmtEur(l.total)}</span>
            </button>
            {#if openLine === l.key}
              <div class="edit stack">
                <Num label={t('Prix unitaire TTC')} mode="raw" unit={`€/${l.unit}`} step={0.5} value={l.price} onchange={(v) => app.commit((p) => setLinePrice(p, l, v))} />
                {#if !l.covered}<button class="btn" onclick={() => convert(l)}><FilePlus2 size={14} />{t('Convertir en poste')}</button>{/if}
              </div>
            {/if}
          </li>
        {/each}
      </ul>
    {:else}<p class="muted">{t('Marquez des éléments À créer ou À démolir, ou cochez ce qui est à refaire dans une pièce.')}</p>{/each}
    <button class="btn" onclick={() => app.exportCsv()}><Download size={14} />{t('Exporter en CSV')}</button>
  </section>
</div>

<style>
  .bud { padding: 12px; gap: 18px; }
  .sum span { display: block; font-size: 12px; color: var(--soft); }
  .sum b { font-size: 26px; font-weight: 750; letter-spacing: -0.015em; }
  .bar { display: flex; height: 12px; gap: 1px; overflow: hidden; border-radius: 1px; }
  dl { display: grid; gap: 3px; margin: 0; }
  dl div { display: flex; justify-content: space-between; gap: 8px; }
  dt { display: flex; align-items: center; gap: 6px; color: var(--soft); }
  dt i { width: 9px; height: 9px; border-radius: 1px; }
  dd { margin: 0; font-weight: 600; }
  .sep { margin-top: 3px; padding-top: 4px; border-top: 1px solid var(--rule); }
  ul { display: grid; margin: 0; padding: 0; list-style: none; border-top: 1px solid var(--rule); }
  li { border-bottom: 1px solid var(--rule); }
  .line { display: flex; justify-content: space-between; gap: 10px; width: 100%; padding: 7px 2px; border: 0; background: transparent; text-align: left; }
  .line:hover { background: var(--panel-2); }
  .line b { display: block; font-weight: 600; }
  small { display: block; font-size: 11.5px; color: var(--soft); }
  .amt { text-align: right; white-space: nowrap; font-weight: 600; }
  .edit { padding: 6px 2px 12px; }
  h3 { display: flex; justify-content: space-between; gap: 8px; margin: 4px 0 -4px; font-size: 13px; font-weight: 650; }
  .covered .line b, .covered .amt { color: var(--soft); text-decoration: line-through; }
</style>
