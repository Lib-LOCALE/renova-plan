<script lang="ts">
  import { X } from '@lucide/svelte';
  import { daylight, fmtHour, moments, sunAt, type Season } from '../model/sun';
  import { isLit } from '../model/lamps';
  import { visibleIn } from '../model/types';
  import { app } from '../state/app.svelte';
  import { t } from '../state/i18n.svelte';
  import Icon from './Icon.svelte';

  const SEASONS: { id: Season; label: string }[] = [{ id: 'summer', label: 'Été' }, { id: 'mid', label: 'Mi-saison' }, { id: 'winter', label: 'Hiver' }];
  const TOWARD = ['Soleil au Nord', 'Soleil au Nord-Est', 'Soleil à l’Est', 'Soleil au Sud-Est', 'Soleil au Sud', 'Soleil au Sud-Ouest', 'Soleil à l’Ouest', 'Soleil au Nord-Ouest'];
  const NAMES = ['Nord', 'Nord-Est', 'Est', 'Sud-Est', 'Sud', 'Sud-Ouest', 'Ouest', 'Nord-Ouest'];
  const sun = $derived(sunAt(app.project, app.season, app.hour));
  const day = $derived(daylight(app.project, app.season));
  const mom = $derived(moments(app.project, app.season));
  const buttons = $derived([{ label: 'Matin', h: mom.morning }, { label: 'Midi', h: mom.noon }, { label: 'Soir', h: mom.evening }]);
  const lit = $derived(app.project.items.filter((i) => isLit(i) && visibleIn(i.status, app.phase)).length);
  const side = $derived(Math.round(sun.azimuth / 45) % 8);
</script>

<section class="pilot" data-ui aria-label={t('Soleil')} style={`bottom:${app.drawerHeight + 34}px`}>
  <div class="top">
    <svg width="42" height="42" viewBox="-21 -21 42 42" aria-hidden="true">
      <circle r="19.5" class="rose" />
      <g transform={`rotate(${app.project.north})`}><path d="M0 -14L4.5 0H-4.5Z" class="n" /><path d="M0 14L4.5 0H-4.5Z" class="s" /></g>
      {#if !app.night}<circle cx={sun.dir.x * 19.5} cy={sun.dir.y * 19.5} r="4" class="dot" />{/if}
    </svg>
    <div class="say">{#if app.night}<b>{t('Nuit tombée')}</b><span>{lit ? `${lit} ${t(lit > 1 ? 'lampes allumées' : 'lampe allumée')}` : t('Aucune lampe allumée')}</span>{:else}<b>{t(TOWARD[side])}</b><span>{t('Hauteur')} {Math.max(0, Math.round(sun.altitude))}° · {t('ombre côté')} {t(NAMES[(side + 4) % 8])}</span>{/if}</div>
    {#if !app.night}<strong>{fmtHour(app.hour)}</strong>{/if}
    <button class="icon" aria-label={t('Fermer le soleil')} title={t('Fermer le soleil')} onclick={() => app.toggleSun()}><X size={17} /></button>
  </div>
  <div class="seg full" role="group" aria-label={t('Moment')}>{#each buttons as b}<button aria-pressed={!app.night && Math.abs(app.hour - b.h) < 0.4} onclick={() => (app.hour = b.h)}>{t(b.label)}</button>{/each}<button aria-pressed={app.night} onclick={() => (app.night = true)}>{t('Nuit')}</button></div>
  <input type="range" class:asleep={app.night} aria-label={t('Heure')} min={day.rise} max={day.set} step="0.05" bind:value={app.hour} />
  <div class="ends"><span>{t('Lever')} {fmtHour(day.rise)}</span><span>{t('Coucher')} {fmtHour(day.set)}</span></div>
  <div class="seg full" role="group" aria-label={t('Saison')}>{#each SEASONS as s}<button aria-pressed={app.season === s.id} onclick={() => app.setSeason(s.id)}>{t(s.label)}</button>{/each}</div>
  {#if app.panel !== 'sun'}<button class="btn" onclick={() => (app.panel = 'sun')}><Icon name="garden" size={17} />{t('Terrain et arbres')}</button>{/if}
</section>

<style>
  .pilot { position: absolute; right: calc(80px + var(--side)); z-index: 15; display: grid; gap: 9px; width: 312px; padding: 12px; background: var(--panel); border-radius: 18px; box-shadow: var(--isle); }
  .top { display: flex; align-items: center; gap: 9px; }
  .top svg { flex: none; overflow: visible; }
  .rose { fill: var(--panel-2); stroke: var(--rule); }
  .n { fill: var(--accent); }
  .s { fill: var(--soft); opacity: 0.5; }
  .dot { fill: var(--sun-arc); stroke: var(--panel); stroke-width: 1.5px; }
  .say { flex: 1; display: grid; min-width: 0; font-size: 14.5px; line-height: 1.25; }
  .say span { color: var(--soft); font-size: 12.5px; }
  strong { color: var(--sun); font-size: 16px; font-variant-numeric: tabular-nums; }
  .top .icon { width: 28px; height: 28px; margin: -8px -5px 0 -4px; align-self: flex-start; color: var(--soft); }
  .seg button[aria-pressed='true'] { color: var(--sun); }
  input[type='range'] { accent-color: var(--sun); margin: 2px 0 -4px; }
  .asleep { opacity: 0.4; }
  .ends { display: flex; justify-content: space-between; color: var(--soft); font-size: 12.5px; font-variant-numeric: tabular-nums; }
</style>
