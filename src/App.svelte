<script lang="ts">
  import { Check, Download, FileInput, FilePlus2, FileText, FolderOpen, Languages, CircleHelp, LocateFixed, Minus, RefreshCw, SaveAll, X, Palette, Megaphone, Ruler, Settings2 } from '@lucide/svelte';
  import logo from '../icons/icon-static.svg?url';
  import { computeEstimate, fmtArea, fmtEur } from './lib/model/estimate';
  import type { Phase } from './lib/model/types';
  import { app, type Panel, type Theme } from './lib/state/app.svelte';
  import { editor } from './lib/state/editor.svelte';
  import { i18n, t } from './lib/state/i18n.svelte';
  import { isTauri } from './lib/state/platform';
  import type { ViewMode } from './lib/three/scene';
  import { APP_VERSION, updater } from './lib/state/update.svelte';
  import BudgetPanel from './lib/ui/BudgetPanel.svelte';
  import BuildBar from './lib/ui/BuildBar.svelte';
  import FilmBar from './lib/ui/FilmBar.svelte';
  import Icon from './lib/ui/Icon.svelte';
  import Dialogs from './lib/ui/Dialogs.svelte';
  import Inspector from './lib/ui/Inspector.svelte';
  import NetworksPanel from './lib/ui/NetworksPanel.svelte';
  import PlanView from './lib/ui/PlanView.svelte';
  import RoomsPanel from './lib/ui/RoomsPanel.svelte';
  import SunPanel from './lib/ui/SunPanel.svelte';
  import SunPilot from './lib/ui/SunPilot.svelte';
  import View3D from './lib/ui/View3D.svelte';

  const PHASES: { id: Phase; label: string }[] = [
    { id: 'before', label: 'Avant' },
    { id: 'site', label: 'Chantier' },
    { id: 'after', label: 'Après' },
  ];
  const THEMES: { id: Theme; label: string }[] = [
    { id: 'light', label: 'Clair' },
    { id: 'dark', label: 'Sombre' },
    { id: 'dracula', label: 'Dracula' },
  ];
  const MODES: { id: ViewMode; label: string }[] = [
    { id: 'level', label: 'Ce niveau' },
    { id: 'model', label: 'Toute la maison' },
    { id: 'exploded', label: 'Étages séparés' },
    { id: 'exterior', label: 'Extérieur' },
    { id: 'top', label: 'Vue de dessus' },
  ];
  const WALLS = [
    { id: 1, label: 'Hauts' },
    { id: 0.55, label: 'Mi-hauteur' },
    { id: 0.12, label: 'Bas' },
  ];
  const GRIDS = [0.01, 0.05, 0.1, 0.5];
  let split = $state(0.5);
  let menu = $state<null | 'main' | 'eye'>(null);
  const busyTool = $derived(app.tool !== 'select' || !!editor.placing);
  const walking = $derived(app.mode3d === 'walk' && app.layout !== 'plan');
  let calibration = $state('');
  const est = $derived(computeEstimate(app.project));
  const levelsDesc = $derived([...app.project.levels].reverse());
  const empty = $derived(!app.project.walls.some((w) => w.level === app.level) && !app.project.plot && !(app.project.zones?.length));
  const hint = $derived.by(() => {
    const p = editor.placing;
    if (p?.type === 'opening') return 'Cliquez sur un mur pour la poser · Échap pour terminer';
    if (p?.type === 'room') return 'Cliquez pour poser la pièce · elle s’accroche aux murs voisins';
    if (p?.type === 'plot') return 'Cliquez pour poser la parcelle · R pour tourner · Échap pour annuler';
    if (p?.type === 'zone') return 'Cliquez pour poser la zone · R pour tourner · Échap pour annuler';
    if (p?.type === 'cover') return 'Cliquez sur un mur, ou dans une pièce pour tous ses murs · Échap pour terminer';
    if (p?.type === 'floor' || p?.type === 'color') return 'Cliquez sur les pièces à changer · Échap pour terminer';
    if (p?.type === 'outdoor-surface') return 'Cliquez dans la parcelle ou sur une zone extérieure · Échap pour terminer';
    if (p) return 'Cliquez pour poser · R pour tourner · Échap pour annuler';
    if (app.tool === 'wall') return editor.drafting ? 'Relâchez ou cliquez pour finir · tapez une longueur si besoin' : 'Appuyez et glissez pour tracer le mur';
    if (app.tool === 'room') return 'Appuyez et glissez pour tracer la pièce';
    if (app.tool === 'plot') return 'Appuyez et glissez pour tracer la parcelle';
    if (app.tool === 'zone') return 'Appuyez et glissez pour tracer la zone extérieure';
    if (app.tool === 'erase') return 'Cliquez sur ce que vous voulez retirer · Échap pour arrêter';
    if (app.tool === 'measure' || app.tool === 'dim' || app.tool === 'calibrate') return 'Appuyez et glissez entre deux points';
    if (app.tool === 'split') return 'Cliquez sur le mur à l’endroit où le couper · Échap pour arrêter';
    if (app.tool === 'detect') return 'Cliquez dans un espace fermé par des murs';
    if (app.tool === 'pin') return 'Cliquez à l’endroit où la photo a été prise · Échap pour annuler';
    if (app.tool === 'note') return 'Cliquez où poser la note';
    if (walking) return 'Z Q S D ou flèches pour marcher · glisser pour regarder';
    return empty ? 'Pour commencer, faites glisser une pièce depuis le bas de l’écran' : '';
  });

  $effect(() => {
    document.documentElement.dataset.theme = app.theme;
    document.documentElement.lang = i18n.lang;
    document.title = `${app.dirty ? '• ' : ''}${app.project.name} — RenovaPlan`;
  });

  function setLayout(v: typeof app.layout) {
    app.layout = v;
    app.savePrefs();
  }
  function togglePanel(p: Panel) {
    app.panel = app.panel === p ? null : p;
  }
  function startSplit(e: PointerEvent) {
    const box = (e.currentTarget as HTMLElement).parentElement!.getBoundingClientRect();
    const mv = (m: PointerEvent) => (split = Math.max(0.25, Math.min(0.75, (m.clientX - box.left) / box.width)));
    const up = () => {
      window.removeEventListener('pointermove', mv);
      window.removeEventListener('pointerup', up);
    };
    window.addEventListener('pointermove', mv);
    window.addEventListener('pointerup', up);
  }
  function onKey(e: KeyboardEvent) {
    const target = e.target as HTMLElement;
    if (target.closest('input,textarea,select,dialog')) {
      if (e.key === 'Escape') target.blur?.();
      return;
    }
    if (editor.key(e)) {
      e.preventDefault();
      return;
    }
    const k = e.key.toLowerCase();
    if (e.ctrlKey || e.metaKey) {
      const run: Record<string, () => void> = { z: () => (e.shiftKey ? app.redo() : app.undo()), y: () => app.redo(), s: () => app.save(e.shiftKey), o: () => app.open(), d: () => app.duplicateSelection(), n: () => (app.dialog = 'new') };
      if (run[k]) {
        e.preventDefault();
        run[k]();
      }
      return;
    }
    if (e.key === 'Delete' || e.key === 'Backspace') editor.eraseSelection();
    else if (e.key === 'F1' || e.key === '?') {
      e.preventDefault();
      app.dialog = 'help';
    } else if (k === '1') setLayout('3d');
    else if (k === '2') setLayout('plan');
    else if (k === '3') setLayout('split');
  }
  function addLevel() {
    app.commit((p) => {
      const last = p.levels.at(-1)!;
      const id = `l${Date.now().toString(36)}`;
      p.levels.push({ id, name: `${t('Niveau')} ${p.levels.length}`, elevation: last.elevation + last.height + last.slab, height: last.height, slab: last.slab });
      queueMicrotask(() => (app.level = id));
    });
  }
  function toggleMenu(e: MouseEvent, id: typeof menu) {
    e.stopPropagation();
    menu = menu === id ? null : id;
  }
  function finish() {
    editor.cancel();
    app.tool = 'select';
  }
  function closeAnd(fn: () => void) {
    menu = null;
    fn();
  }
</script>

<svelte:window onkeydown={onKey} onclick={() => (menu = null)} />

<div class="shell" style={`--side:${app.panel ? 358 : 0}px`}>
  <main class="views" style={app.layout === 'split' ? `--split:${split}` : ''} data-layout={app.layout}>
    {#if app.layout !== '3d'}<section class="pane plan-pane"><PlanView /></section>{/if}
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    {#if app.layout === 'split'}<div class="gutter" data-ui onpointerdown={startSplit}></div>{/if}
    {#if app.layout !== 'plan'}<section class="pane"><View3D /></section>{/if}
  </main>

  <header data-ui>
    <div class="isle brand">
      <img src={logo} alt="" width="26" height="26" />
      <input aria-label={t('Nom du projet')} value={app.project.name} onchange={(e) => { const v = e.currentTarget.value.trim(); if (v) app.commit((p) => (p.name = v)); }} />
      <span class="ver" title={`RenovaPlan v${APP_VERSION}`}>v{APP_VERSION}</span>
      <i class="sep"></i>
      <button class="sq" disabled={!app.past.length} onclick={() => app.undo()} title="Ctrl+Z" aria-label={t('Annuler')}><Icon name="undo" /></button>
      <button class="sq" disabled={!app.future.length} onclick={() => app.redo()} title="Ctrl+Y" aria-label={t('Rétablir')}><Icon name="redo" /></button>
    </div>
    <div class="isle layouts" role="group" aria-label={t('Affichage')}>
      <button aria-pressed={app.layout === '3d'} onclick={() => setLayout('3d')}><Icon name="cube" size={18} />3D</button>
      <button aria-pressed={app.layout === 'plan'} onclick={() => setLayout('plan')}><Icon name="plan" size={18} />{t('Plan')}</button>
      <button aria-pressed={app.layout === 'split'} onclick={() => setLayout('split')}><Icon name="split" size={18} />{t('Les deux')}</button>
    </div>
    <div class="right">
      <div class="isle">
        <button class="sum" title={t('Pièces')} aria-pressed={app.panel === 'rooms'} onclick={() => togglePanel('rooms')}>{fmtArea(est.carrezArea)}</button>
        <button class="sum" title={t('Budget')} aria-pressed={app.panel === 'budget'} onclick={() => togglePanel('budget')}><Icon name="wallet" size={19} />{fmtEur(est.total)}</button>
        <button class="sq" title={t('Réseaux')} aria-label={t('Réseaux')} aria-pressed={app.panel === 'networks'} onclick={() => togglePanel('networks')}><Icon name="bolt" /></button>
        {#if updater.status === 'ready' && updater.available}
          <button class="update-ready" disabled={updater.installing} onclick={() => updater.installNow()} title={`${t('Installer la mise à jour')} v${updater.available}`}><Download size={18} /><span>{t('Mettre à jour')}</span></button>
        {/if}
        <button class="sq save" title={`${t('Enregistrer')} (Ctrl+S)`} aria-label={t('Enregistrer')} onclick={() => app.save()}><Icon name="save" />{#if app.dirty}<em></em>{/if}</button>
        <div class="menu-wrap">
          <button class="sq" aria-expanded={menu === 'main'} aria-label={t('Menu')} onclick={(e) => toggleMenu(e, 'main')}><Icon name="menu" /></button>
          {#if menu === 'main'}
            <div class="menu pop" role="menu" onclick={(e) => e.stopPropagation()} onkeydown={() => {}} tabindex="-1">
              <button onclick={() => closeAnd(() => (app.dialog = 'new'))}><FilePlus2 size={17} />{t('Nouveau projet')}</button>
              <button onclick={() => closeAnd(() => app.open())}><FolderOpen size={17} />{t('Ouvrir un projet')}</button>
              <button title="Sweet Home 3D, PDF, GLB, OBJ, image" onclick={() => closeAnd(() => void editor.importFile())}><FileInput size={17} />{t('Importer un fichier')}</button>
              <button title="Ctrl+Maj+S" onclick={() => closeAnd(() => app.save(true))}><SaveAll size={17} />{t('Enregistrer sous…')}</button>
              <hr />
              <button onclick={() => closeAnd(() => app.exportSvg())}><Download size={17} />{t('Exporter le plan')}</button>
              <button onclick={() => closeAnd(() => app.exportPng())}><Download size={17} />{t('Exporter une image 3D')}</button>
              <button onclick={() => closeAnd(() => app.exportDxf())}><Download size={17} />{t('Exporter en DXF')}</button>
              <button onclick={() => closeAnd(() => app.exportGlb())}><Download size={17} />{t('Exporter la 3D en GLB')}</button>
              <button onclick={() => closeAnd(() => app.exportCsv())}><Download size={17} />{t('Exporter le budget')}</button>
              <button onclick={() => closeAnd(() => (app.dialog = 'sheets'))}><Ruler size={17} />{t('Plans à l’échelle')}</button>
              <button onclick={() => closeAnd(() => (app.dialog = 'report'))}><FileText size={17} />{t('Dossier pour artisans')}</button>
              <hr />
              <button onclick={() => closeAnd(() => { app.selection = []; app.panel = 'props'; })}><Settings2 size={17} />{t('Réglages')}</button>
              <div class="themes"><Palette size={17} />{#each THEMES as th}<button aria-pressed={app.theme === th.id} onclick={() => { app.theme = th.id; app.savePrefs(); }}>{t(th.label)}</button>{/each}</div>
              <button onclick={() => i18n.toggle()}><Languages size={17} />{i18n.lang === 'fr' ? 'English' : 'Français'}</button>
              <button onclick={() => closeAnd(() => app.showNews())}><Megaphone size={17} />{t('Nouveautés')}</button>
              <button onclick={() => closeAnd(() => (app.dialog = 'help'))}><CircleHelp size={17} />{t('Aide')}</button>
              <hr />
              {#if isTauri()}
                {#if updater.status === 'ready' && updater.available}
                  <button disabled={updater.installing} onclick={() => closeAnd(() => updater.installNow())}><Download size={17} />{t('Installer')} v{updater.available}</button>
                {:else}
                  <button disabled={updater.status === 'checking'} onclick={() => { menu = null; void updater.check({ silent: false, autoInstall: false }); }}><RefreshCw size={17} />{updater.status === 'checking' ? t('Vérification…') : t('Rechercher une mise à jour')}</button>
                {/if}
              {/if}
              <div class="menu-ver">RenovaPlan v{APP_VERSION}</div>
            </div>
          {/if}
        </div>
      </div>
      <div class="isle phases" role="group" aria-label={t('Travaux')}>
        {#each PHASES as ph}<button aria-pressed={!app.compare && app.phase === ph.id} onclick={() => app.setPhase(ph.id)}>{t(ph.label)}</button>{/each}
        <button aria-pressed={app.compare} title={t('Avant et après, côte à côte dans la 3D')} onclick={() => app.toggleCompare()}>{t('Comparer')}</button>
      </div>
    </div>
  </header>

  <div class="isle levels" data-ui role="group" aria-label={t('Niveaux')}>
    <button class="add" title={t('Ajouter un étage')} onclick={addLevel}><Icon name="plus" size={17} />{t('Étage')}</button>
    {#each levelsDesc as l}<button title={l.name} aria-pressed={app.level === l.id} onclick={() => { editor.cancel(); app.level = l.id; app.selection = []; }}><span>{l.name}</span></button>{/each}
  </div>

  <div class="isle tools" data-ui role="group" aria-label={t('Vue')}>
    {#if app.layout === 'plan'}
      <button class="sq" title={t('Zoom avant')} aria-label={t('Zoom avant')} onclick={() => app.zoomPlan?.(1.25)}><Icon name="plus" /></button>
      <button class="sq" title={t('Zoom arrière')} aria-label={t('Zoom arrière')} onclick={() => app.zoomPlan?.(0.8)}><Minus size={20} /></button>
    {/if}
    <button class="sq" title={t('Tout voir')} aria-label={t('Tout voir')} onclick={() => app.fitTick++}><LocateFixed size={20} /></button>
    <button class="sq" title={t('Soleil')} aria-label={t('Soleil')} aria-pressed={app.sun} onclick={() => app.toggleSun()}><Icon name="sun" /></button>
    <button class="sq" title={t('Ce qui est affiché')} aria-label={t('Ce qui est affiché')} aria-expanded={menu === 'eye'} onclick={(e) => toggleMenu(e, 'eye')}><Icon name="eye" /></button>
    {#if app.layout !== 'plan'}<button class="sq" title={t('Se promener')} aria-label={t('Se promener')} aria-pressed={walking} onclick={() => { finish(); app.mode3d = walking ? 'level' : 'walk'; }}><Icon name="walk" /></button>{/if}
    <button class="sq" title={t('Vues et photos')} aria-label={t('Vues et photos')} aria-pressed={app.film} onclick={() => { finish(); app.film = !app.film; }}><Icon name="photo" /></button>
    {#if menu === 'eye'}
      <div class="pop side-pop" role="presentation" onclick={(e) => e.stopPropagation()}>
        {#if app.layout !== 'plan'}
          <div class="list" role="group" aria-label={t('Vue 3D')}>{#each MODES as m}<button aria-pressed={app.mode3d === m.id} onclick={() => (app.mode3d = m.id)}>{t(m.label)}</button>{/each}</div>
          {#if app.mode3d !== 'exterior' && app.mode3d !== 'walk'}
            <span class="cap">{t('Hauteur des murs')}</span>
            <div class="seg full" role="group" aria-label={t('Hauteur des murs')}>{#each WALLS as w}<button aria-pressed={app.wallCut === w.id} onclick={() => (app.wallCut = w.id)}>{t(w.label)}</button>{/each}</div>
          {/if}
          <hr />
        {/if}
        <label class="check"><input type="checkbox" bind:checked={app.showFurniture} />{t('Meubles')}</label>
        <label class="check"><input type="checkbox" bind:checked={app.showElectrical} />{t('Électricité')}</label>
        <label class="check"><input type="checkbox" bind:checked={app.showWater} />{t('Plomberie')}</label>
        {#if app.layout !== '3d'}<label class="check"><input type="checkbox" bind:checked={app.showDims} />{t('Cotes')}</label>
          <label class="check"><input type="checkbox" bind:checked={app.showLabels} />{t('Noms des pièces')}</label>
          <hr />
          <label class="check"><input type="checkbox" bind:checked={app.snap} onchange={() => app.savePrefs()} />{t('Accrochage')}</label>
          <div class="seg full" role="group" aria-label={t('Pas de la grille')}>{#each GRIDS as g}<button aria-pressed={app.grid === g} onclick={() => { app.grid = g; app.savePrefs(); }}>{g * 100} cm</button>{/each}</div>{/if}
      </div>
    {/if}
  </div>

  {#if hint}<div class="hint" data-ui role="status" style={`bottom:${app.drawerHeight + 34}px`}>{t(hint)}{#if busyTool}<button onclick={finish}>{t('Terminer')}</button>{/if}</div>{/if}
  {#if editor.calibration}
    <form class="calib" data-ui onsubmit={(e) => { e.preventDefault(); editor.applyCalibration(calibration); calibration = ''; }}>
      <label for="calib-v">{t('Longueur réelle (m)')}</label>
      <input id="calib-v" inputmode="decimal" bind:value={calibration} />
      <button class="btn primary">{t('Appliquer')}</button>
    </form>
  {/if}

  {#if app.panel}
    <aside class="side" data-ui aria-label={t('Panneau')}>
      <div class="side-head">
        <h2>{app.panel === 'rooms' ? t('Pièces') : app.panel === 'budget' ? t('Budget') : app.panel === 'networks' ? t('Réseaux') : app.panel === 'sun' ? t('Terrain et soleil') : app.selection.length ? t('Détails') : t('Réglages')}</h2>
        <button class="icon" aria-label={t('Fermer')} onclick={() => (app.panel = null)}><X size={19} /></button>
      </div>
      <div class="side-body">{#if app.panel === 'rooms'}<RoomsPanel />{:else if app.panel === 'networks'}<NetworksPanel />{:else if app.panel === 'sun'}<SunPanel />{:else if app.panel === 'props'}<Inspector />{:else}<BudgetPanel />{/if}</div>
    </aside>
  {/if}

  {#if app.sun}<SunPilot />{/if}
  {#if app.film}<FilmBar />{:else}<BuildBar />{/if}
  {#if app.toast}<div class="toast" class:err={app.toast.kind === 'err'} role="status">{#if app.toast.kind === 'ok'}<Check size={16} />{/if}{app.toast.text}</div>{/if}
</div>
<Dialogs />

<style>
  .shell { position: relative; height: 100%; overflow: hidden; background: var(--ground); }
  .views { position: absolute; inset: 0; display: flex; }
  .pane { position: relative; flex: 1 1 0; min-width: 0; }
  [data-layout='split'] .plan-pane { flex: 0 0 calc(var(--split) * 100%); }
  .gutter { flex: 0 0 6px; background: var(--rule); cursor: col-resize; }

  header { position: absolute; top: 18px; left: 18px; right: 18px; z-index: 30; display: grid; grid-template-columns: 1fr auto 1fr; align-items: start; gap: 12px; pointer-events: none; }
  .brand { justify-self: start; min-width: 0; max-width: 100%; }
  .brand img { flex: none; margin: 0 2px 0 8px; }
  .brand input { flex: 0 1 150px; width: 150px; min-width: 60px; min-height: 34px; padding: 4px 6px; border-color: transparent; background: transparent; font-size: 15px; font-weight: 650; text-overflow: ellipsis; }
  .brand input:hover, .brand input:focus { background: var(--panel-2); }
  .ver { flex: none; margin: 0 8px 0 2px; font-size: 12px; color: var(--soft); font-variant-numeric: tabular-nums; }
  .sep { flex: none; width: 1px; height: 20px; margin-right: 4px; background: var(--rule); }
  .right { justify-self: end; display: grid; justify-items: end; gap: 12px; }
  .right button.sum { padding: 0 10px; color: var(--ink); font-weight: 650; font-variant-numeric: tabular-nums; }
  .right button.sum[aria-pressed='true'] { background: var(--on); color: var(--on-ink); }
  .save { position: relative; }
  .save em { position: absolute; top: 7px; right: 7px; width: 8px; height: 8px; border: 1.5px solid var(--panel); border-radius: 50%; background: var(--mark); }
  .isle button.update-ready, .isle button.update-ready:hover:not(:disabled) { background: var(--accent); color: var(--accent-ink); font-weight: 650; }
  .phases { padding: 4px; }
  .phases button { height: 32px; padding: 0 11px; font-size: 13.5px; }
  .phases button[aria-pressed='true'] { background: color-mix(in srgb, var(--panel-2) 82%, var(--mark) 9%); color: var(--ink); }

  .menu-wrap { position: relative; }
  .pop { position: absolute; z-index: 60; display: grid; gap: 1px; padding: 6px; color: var(--ink); background: var(--panel); border-radius: 14px; box-shadow: var(--isle), 0 0 0 1px var(--rule); }
  .menu { top: 50px; right: -5px; width: 256px; }
  .menu > button { justify-content: flex-start; gap: 10px; height: 36px; padding: 0 10px; color: var(--ink); font-weight: 500; }
  .pop hr { width: 100%; margin: 5px 0; border: 0; border-top: 1px solid var(--rule); }
  .themes { display: flex; align-items: center; gap: 3px; padding: 3px 10px; }
  .themes button { height: 30px; padding: 0 8px; border-radius: 8px; font-size: 13px; }
  .menu-ver { padding: 4px 10px; font-size: 12px; color: var(--soft); font-variant-numeric: tabular-nums; }

  .levels { position: absolute; left: 18px; bottom: 26px; z-index: 15; flex-direction: column; align-items: stretch; gap: 2px; max-width: 147px; max-height: calc(100% - 190px); overflow-y: auto; scrollbar-width: thin; }
  .levels button { flex: none; justify-content: flex-start; }
  .levels span { overflow: hidden; text-overflow: ellipsis; }
  .tools { position: absolute; right: calc(18px + var(--side)); bottom: 26px; z-index: 16; flex-direction: column; }
  .tools > button[aria-expanded='true'] { background: var(--panel-2); color: var(--ink); }
  .side-pop { right: 58px; bottom: 0; width: 226px; padding: 10px; gap: 4px; }
  .list { display: grid; gap: 1px; }
  .list button { height: 34px; padding: 0 10px; }
  .side-pop .cap { margin: 8px 0 2px 2px; font-size: 13px; color: var(--soft); }
  .side-pop .seg button { flex: 1; height: 32px; padding: 0 4px; font-size: 13px; }
  .side-pop .seg button[aria-pressed='true'] { background: var(--panel); color: var(--ink); }
  .check { display: flex; align-items: center; gap: 9px; min-height: 32px; padding: 0 8px; border-radius: 8px; font-size: 14px; }
  .check:hover { background: var(--panel-2); }

  .hint { position: absolute; left: calc((100% - var(--side)) / 2); z-index: 13; display: flex; align-items: center; gap: 12px; max-width: calc(100% - 160px - var(--side)); min-height: 40px; padding: 5px 16px; color: var(--bar-ink); background: var(--bar); border-radius: 20px; font-size: 14.5px; font-weight: 550; pointer-events: none; transform: translateX(-50%); }
  .hint button { height: 30px; margin-right: -11px; padding: 0 13px; border: 0; border-radius: 15px; background: var(--bar-ink); color: var(--bar); font-weight: 650; pointer-events: auto; }
  .calib { position: absolute; top: 80px; left: 50%; z-index: 29; display: flex; align-items: center; gap: 8px; padding: 9px 11px; background: var(--panel); border-radius: 14px; box-shadow: var(--isle); transform: translateX(-50%); }
  .calib input { width: 90px; }
  .side { position: absolute; top: 138px; right: 18px; bottom: 26px; z-index: 17; display: flex; flex-direction: column; width: 340px; overflow: hidden; background: var(--panel); border-radius: 18px; box-shadow: var(--isle); }
  .side-head { display: flex; align-items: center; justify-content: space-between; min-height: 50px; padding: 4px 8px 0 16px; }
  .side-head h2 { font-size: 17px; }
  .side-body { flex: 1; min-height: 0; overflow: auto; }
  .toast { position: absolute; left: 50%; top: 80px; z-index: 70; display: flex; align-items: center; gap: 7px; max-width: 60vw; padding: 9px 15px; color: var(--bar-ink); background: var(--bar); border-radius: 12px; box-shadow: var(--isle); transform: translateX(-50%); }
  .toast.err { background: var(--st-demolish); color: #fff; }
  @media (max-width: 1240px) { .ver { display: none; } .update-ready span { display: none; } header { gap: 8px; } .layouts button { padding: 0 10px; } }
</style>
