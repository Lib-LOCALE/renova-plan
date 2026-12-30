<script lang="ts">
  import { AlertTriangle, Check, Download, Plus } from '@lucide/svelte';
  import { catalogEntry, itemElevation } from '../model/catalog';
  import { board, CIRCUIT_LABEL, electricReport, isMet, itemRoom, socketsOf, type Alert, type Check as ElecCheck, type CheckKind } from '../model/electric';
  import { fmtLen } from '../model/estimate';
  import { wasteDrop, waterNet, waterReport } from '../model/water';
  import { app } from '../state/app.svelte';
  import { editor } from '../state/editor.svelte';
  import { t } from '../state/i18n.svelte';

  const CHECK_LABEL: Record<CheckKind, string> = {
    sockets: 'Prises',
    counter: 'Prises du plan de travail',
    light: 'Lumière',
    switch: 'Interrupteur',
    rj45: 'Prises réseau',
    vent: 'Bouche d’air',
    cook: 'Sortie pour la plaque',
    panel: 'Tableau',
    'door-light': 'Lampe devant l’entrée',
  };

  const WATER_MISSING = {
    inlet: { label: 'Arrivée d’eau', kind: 'eau-arrivee' },
    heater: { label: 'Chauffe-eau', kind: 'ballon-200' },
    stack: { label: 'Chute d’eaux usées', kind: 'eau-chute' },
  } as const;

  let activeCircuit = $state<string | null>(null);
  let openDone = $state<Record<string, boolean>>({});

  const report = $derived(electricReport(app.project, app.phase));
  const elecBoard = $derived(board(app.project, app.phase));
  const selectedCircuit = $derived(elecBoard.groups.flatMap((g) => g.circuits).find((c) => c.id === activeCircuit));
  const wReport = $derived(waterReport(app.project, app.phase));
  const net = $derived(waterNet(app.project, app.level, app.phase));
  const levelFixtures = $derived(wReport.fixtures.filter((f) => f.item.level === app.level));
  const wasteSizes = $derived(Object.keys(net.length.waste).map(Number).sort((a, b) => a - b));
  const hasWaterLengths = $derived(net.length.cold > 0 || net.length.hot > 0 || wasteSizes.length > 0);
  const unit = $derived(app.project.dimUnit);

  $effect(() => {
    void app.networkTab;
    activeCircuit = null;
    app.networkFocus = [];
  });

  $effect(() => () => {
    app.networkFocus = [];
    app.hoverRoom = null;
  });

  function alertTitle(a: Alert): string {
    if (a.kind === 'volume') return socketsOf(a.item.kind) > 0 ? t('Prise trop près de la douche') : t('Appareil trop près de l’eau');
    if (a.kind === 'panel-bath') return t('Tableau interdit dans la salle d’eau');
    if (a.kind === 'over-hob') return t('Prise au-dessus des plaques');
    return a.kind === 'low' ? t('Posé trop bas') : t('Posé trop haut');
  }

  function alertSub(a: Alert): string {
    const room = itemRoom(app.project, a.item, app.phase);
    if (a.kind === 'volume') {
      const where = a.volume === 1 ? t('au-dessus du bain ou de la douche') : t('à moins de 60 cm');
      return room ? `${t(room.name)}, ${where}` : where;
    }
    if (a.kind === 'panel-bath') return room ? t(room.name) : '';
    const name = a.item.label || t(catalogEntry(a.item.kind).label);
    return `${name} · ${fmtLen(itemElevation(a.item), unit)}`;
  }

  function showAlert(a: Alert) {
    app.level = a.item.level;
    app.select([{ kind: 'item', id: a.item.id }]);
    app.networkFocus = [a.item.id];
    if (app.layout === '3d') app.layout = 'split';
  }

  function toggleCircuit(id: string, items: string[]) {
    if (activeCircuit === id) {
      activeCircuit = null;
      app.networkFocus = [];
    } else {
      activeCircuit = id;
      app.networkFocus = items;
    }
  }

  function toggleDoneRoom(id: string) {
    openDone = { ...openDone, [id]: !openDone[id] };
  }

  function place(kind: string) {
    editor.startPlacing({ type: 'item', kind });
  }
</script>

{#snippet checkLine(c: ElecCheck)}
  {@const met = isMet(c)}
  <div class="ln" class:ok={met}>
    <i class="mk" aria-hidden="true">{#if met}<Check size={15} />{:else}<Plus size={15} />{/if}</i>
    <span class="lbl">
      {t(CHECK_LABEL[c.kind])}{#if c.flow}<small> · {c.flow} m³/h</small>{/if}
    </span>
    <b class="num">{#if met}{c.have}{:else}{c.have} {t('sur')} {c.need}{/if}</b>
    {#if !met}<button class="add" onclick={() => place(c.add)}>{t('Poser')}</button>{/if}
  </div>
{/snippet}

<div class="net stack">
  <div class="seg full" role="tablist" aria-label={t('Réseaux')}>
    <button role="tab" aria-selected={app.networkTab === 'elec'} onclick={() => (app.networkTab = 'elec')}>{t('Électricité')}</button>
    <button role="tab" aria-selected={app.networkTab === 'water'} onclick={() => (app.networkTab = 'water')}>{t('Eau')}</button>
  </div>

  {#if app.networkTab === 'elec'}
    {#if report.alerts.length}
      <div class="stack alerts">
        {#each report.alerts as a (a.item.id + a.kind)}
          <!-- svelte-ignore a11y_no_static_element_interactions -->
          <div class="alert" onmouseenter={() => (app.networkFocus = [a.item.id])} onmouseleave={() => (app.networkFocus = selectedCircuit ? selectedCircuit.items : [])}>
            <i class="ai" aria-hidden="true"><AlertTriangle size={16} /></i>
            <div><b>{alertTitle(a)}</b><small>{alertSub(a)}</small></div>
            <button class="add" onclick={() => showAlert(a)}>{t('Voir')}</button>
          </div>
        {/each}
      </div>
    {/if}

    {#if !report.rooms.length && !report.home.length}
      <p class="muted">{t('Tracez d’abord vos pièces pour vérifier l’électricité.')}</p>
    {:else}
      {#if report.rooms.length}
        <div class="groups">
          {#each report.rooms as r (r.room.id)}
            {@const complete = r.checks.every(isMet)}
            {@const expanded = !complete || !!openDone[r.room.id]}
            <!-- svelte-ignore a11y_no_static_element_interactions -->
            <section class="room" onmouseenter={() => (app.hoverRoom = r.room.id)} onmouseleave={() => (app.hoverRoom = null)}>
              {#if complete}
                <button class="room-head done" aria-expanded={expanded} onclick={() => toggleDoneRoom(r.room.id)}>
                  <b>{t(r.room.name)}</b>
                  <span class="ok-badge"><Check size={14} />{t('Complète')}</span>
                </button>
              {:else}
                <div class="room-head"><b>{t(r.room.name)}</b></div>
              {/if}
              {#if expanded}
                <div class="lines">{#each r.checks as c (c.kind)}{@render checkLine(c)}{/each}</div>
              {/if}
            </section>
          {/each}
        </div>
      {/if}

      {#if report.home.length}
        <section class="room">
          <div class="room-head"><b>{t('Logement')}</b></div>
          <div class="lines">{#each report.home as c (c.kind)}{@render checkLine(c)}{/each}</div>
        </section>
      {/if}
    {/if}

    {#if elecBoard.groups.length}
      <section class="board stack">
        <div class="rowb">
          <h3>{t('Tableau')}</h3>
          <span class="muted num">{elecBoard.modules} {t('modules')} · {elecBoard.rows} {elecBoard.rows > 1 ? t('rangées') : t('rangée')}</span>
        </div>
        <div class="din">
          {#each elecBoard.groups as g, gi (gi)}
            <div class="rail">
              <div class="mod diff" style="flex:2" title={`${g.rating} A · 30 mA · ${g.type}`}>
                <span>{g.rating} A</span>
                <i></i>
              </div>
              {#each g.circuits as c (c.id)}
                <button
                  class="mod br"
                  aria-pressed={activeCircuit === c.id}
                  title={`${t(CIRCUIT_LABEL[c.kind])} · ${c.breaker} A · ${String(c.section).replace('.', ',')} mm²`}
                  onclick={() => toggleCircuit(c.id, c.items)}
                >
                  <span>{c.breaker}</span>
                  <i></i>
                </button>
              {/each}
            </div>
          {/each}
        </div>
        {#if selectedCircuit}
          <div class="circuit-info">
            <b>{t(CIRCUIT_LABEL[selectedCircuit.kind])} · {selectedCircuit.breaker} A · {t('câble')} {String(selectedCircuit.section).replace('.', ',')} mm²</b>
            <small>{selectedCircuit.points} {selectedCircuit.points > 1 ? t('points') : t('point')}{selectedCircuit.rooms.length ? ` : ${selectedCircuit.rooms.map((rn) => t(rn)).join(', ')}` : ''}</small>
          </div>
        {/if}
        <button class="btn" onclick={() => app.exportBoardCsv()}><Download size={14} />{t('Exporter le tableau (CSV)')}</button>
        <p class="note muted">{t('Aide au dessin selon la NF C 15-100 : faites valider par votre électricien.')}</p>
      </section>
    {/if}
  {:else}
    {#if wReport.missing.length}
      <section class="room">
        <div class="room-head"><b>{t('À poser pour tracer')}</b></div>
        <div class="lines">
          {#each wReport.missing as m (m)}
            {@const info = WATER_MISSING[m]}
            <div class="ln">
              <i class="mk" aria-hidden="true"><Plus size={15} /></i>
              <span class="lbl">{t(info.label)}</span>
              <button class="add" onclick={() => place(info.kind)}>{t('Poser')}</button>
            </div>
          {/each}
        </div>
      </section>
    {/if}

    {#if hasWaterLengths}
      <section class="room">
        <div class="room-head"><b>{t('Longueurs estimées')}</b></div>
        <div class="lines">
          {#if net.length.cold > 0}
            <div class="ln ok"><i class="sw" style="background:#2f7fc4"></i><span class="lbl">{t('Eau froide (PER)')}</span><b class="num">{fmtLen(net.length.cold, unit)}</b></div>
          {/if}
          {#if net.length.hot > 0}
            <div class="ln ok"><i class="sw" style="background:#c4322b"></i><span class="lbl">{t('Eau chaude (PER)')}</span><b class="num">{fmtLen(net.length.hot, unit)}</b></div>
          {/if}
          {#each wasteSizes as sz (sz)}
            <div class="ln ok"><i class="sw" style="background:#8a6a4a"></i><span class="lbl">{t('Évacuation PVC')} Ø {sz}</span><b class="num">{fmtLen(net.length.waste[sz], unit)}</b></div>
          {/each}
        </div>
      </section>
    {/if}

    {#if levelFixtures.length}
      <section class="room">
        <div class="room-head"><b>{t('Appareils du niveau')}</b></div>
        <div class="fixtures">
          {#each levelFixtures as f (f.item.id)}
            {@const br = net.branches.find((b) => b.item.id === f.item.id)}
            <button
              class="fix"
              onmouseenter={() => (app.networkFocus = [f.item.id])}
              onmouseleave={() => (app.networkFocus = [])}
              onclick={() => app.select([{ kind: 'item', id: f.item.id }])}
            >
              <b>{f.item.label || t(catalogEntry(f.item.kind).label)}</b>
              <small>
                {#if f.cold}PER {f.cold}{/if}{#if f.hot}{f.cold ? ' · ' : ''}{t('EC')} {f.hot}{/if}{#if f.waste}{(f.cold || f.hot) ? ' · ' : ''}PVC Ø {f.waste}{/if}
              </small>
              {#if br?.waste !== undefined && br.waste > 0}
                <small class="slope">{t('Évacuation')} {fmtLen(br.waste, unit)} · {t('pente min.')} {Math.ceil(wasteDrop(br.waste) * 100)} cm</small>
              {/if}
            </button>
          {/each}
        </div>
      </section>
    {:else if !wReport.missing.length}
      <p class="muted">{t('Posez un évier, une douche, un WC ou un lave-linge pour tracer les tuyaux.')}</p>
    {/if}
  {/if}
</div>

<style>
  .net { padding: 12px; gap: 14px; }
  .seg button[aria-selected='true'] { background: var(--panel); color: var(--ink); font-weight: 600; box-shadow: 0 1px 2px rgb(20 32 48 / 0.18); }
  .alerts { gap: 8px; }
  .alert { display: flex; align-items: center; gap: 10px; padding: 10px 11px; border-radius: 12px; background: color-mix(in srgb, var(--mark) 11%, var(--panel)); }
  .alert > div { flex: 1; min-width: 0; }
  .alert b { display: block; font-size: 13.5px; line-height: 1.2; }
  .alert small { display: block; font-size: 12px; color: var(--soft); }
  .ai { display: flex; flex: none; color: var(--mark); }
  .groups { display: grid; }
  .room { padding: 8px 0; border-top: 1px solid var(--rule); }
  .room-head { display: flex; align-items: center; justify-content: space-between; width: 100%; min-height: 30px; padding: 0; border: 0; background: transparent; text-align: left; }
  .room-head b { font-size: 14px; font-weight: 700; }
  .room-head.done:hover { color: var(--ink); }
  .ok-badge { display: inline-flex; align-items: center; gap: 4px; font-size: 13px; font-weight: 600; color: var(--st-new); }
  .lines { display: grid; margin-top: 2px; }
  .ln { display: flex; align-items: center; gap: 8px; min-height: 32px; font-size: 13.5px; }
  .ln.ok { color: var(--soft); }
  .ln .lbl { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .ln small { font-size: 12px; color: var(--soft); }
  .ln b { flex: none; font-size: 13px; font-weight: 650; white-space: nowrap; }
  .mk { display: flex; flex: none; color: var(--mark); }
  .ln.ok .mk { color: var(--st-new); }
  .sw { flex: none; width: 10px; height: 10px; border-radius: 50%; }
  .add { flex: none; padding: 4px 10px; border: 1px solid var(--rule); border-radius: 8px; background: var(--panel); color: var(--on); font-size: 13px; font-weight: 600; white-space: nowrap; }
  .add:hover { background: var(--panel-2); border-color: color-mix(in srgb, var(--soft) 50%, var(--rule)); }
  :global([data-theme='dark']) .add, :global([data-theme='dracula']) .add { color: var(--ink); }
  .board { padding-top: 10px; border-top: 1px solid var(--rule); gap: 8px; }
  .din { display: grid; gap: 6px; padding: 8px; border-radius: 10px; background: var(--panel-2); }
  .rail { display: flex; gap: 3px; }
  .mod { flex: 1; min-width: 0; display: flex; flex-direction: column; align-items: center; justify-content: flex-start; gap: 4px; height: 56px; padding: 5px 2px; border: 1px solid var(--rule); border-radius: 4px; background: var(--panel); color: var(--ink); font-size: 11.5px; font-weight: 700; font-variant-numeric: tabular-nums; }
  .mod i { width: 11px; height: 19px; border-radius: 2px; background: var(--ink); opacity: 0.85; box-shadow: inset 0 7px 0 var(--soft); }
  .mod.diff i { width: 22px; background: var(--on); opacity: 1; box-shadow: inset 0 7px 0 color-mix(in srgb, var(--on) 65%, var(--on-ink)); }
  .br { cursor: pointer; }
  .br:hover { border-color: var(--soft); }
  .br[aria-pressed='true'] { border-color: var(--accent); box-shadow: inset 0 0 0 1.5px var(--accent); }
  .circuit-info { display: grid; gap: 2px; padding: 6px 8px; border-radius: 8px; background: var(--panel-2); }
  .circuit-info b { font-size: 13px; }
  .circuit-info small { font-size: 12px; color: var(--soft); }
  .note { font-size: 11.5px; line-height: 1.3; }
  .fixtures { display: grid; gap: 4px; margin-top: 4px; }
  .fix { display: grid; gap: 1px; padding: 6px 8px; border: 1px solid var(--rule); border-radius: 8px; background: var(--panel); text-align: left; }
  .fix:hover { background: var(--panel-2); border-color: color-mix(in srgb, var(--soft) 50%, var(--rule)); }
  .fix b { font-size: 13px; font-weight: 600; }
  .fix small { font-size: 12px; color: var(--soft); }
  .fix .slope { color: var(--ink); }
</style>
