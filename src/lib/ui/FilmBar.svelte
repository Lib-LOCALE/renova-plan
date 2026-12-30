<script lang="ts">
  import { X } from '@lucide/svelte';
  import { byDate } from '../model/views';
  import type { View } from '../model/types';
  import { app } from '../state/app.svelte';
  import { i18n, t } from '../state/i18n.svelte';
  import Icon from './Icon.svelte';

  const views = $derived(app.project.views ?? []);
  const photos = $derived(byDate(app.project.photos));
  const day = $derived(new Intl.DateTimeFormat(i18n.lang, { day: 'numeric', month: 'short' }));
  let strip: HTMLDivElement;

  function rename(id: string, name: string) {
    if (name) app.commit((p) => (p.views!.find((v) => v.id === id)!.name = name));
  }
  function remove(v: View) {
    app.commit((p) => (p.views = p.views?.filter((x) => x.id !== v.id)));
    app.notify(t('Vue retirée, Ctrl+Z pour revenir'));
  }
  async function add() {
    const ids = await app.addPhotos();
    if (ids.length === 1) app.openPhoto(ids[0]);
  }
  function wheel(e: WheelEvent) {
    if (strip.scrollWidth <= strip.clientWidth || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    e.preventDefault();
    strip.scrollLeft += e.deltaY;
  }
</script>

<section class="film" data-ui aria-label={t('Vues et photos')} bind:clientHeight={app.drawerHeight}>
  <div class="strip" bind:this={strip} onwheel={wheel}>
    <button class="add" disabled={!app.camera} onclick={() => app.keepView()}><Icon name="frame" size={22} />{t('Garder cette vue')}</button>
    {#each views as v (v.id)}
      <div class="cell view" class:on={app.viewId === v.id}>
        <button class="shot" aria-label={v.name} aria-pressed={app.viewId === v.id} onclick={() => app.openView(v)}><img src={v.thumb} alt="" draggable="false" /></button>
        {#if app.viewId === v.id}
          <button class="drop" title={t('Retirer cette vue')} aria-label={t('Retirer cette vue')} onclick={() => remove(v)}><X size={15} /></button>
          <input aria-label={t('Nom de la vue')} value={v.name} onchange={(e) => rename(v.id, e.currentTarget.value.trim())} onkeydown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
        {:else}<span>{v.name}</span>{/if}
      </div>
    {/each}
    <i class="rule"></i>
    <button class="add" onclick={add}><Icon name="photo" size={22} />{t('Ajouter une photo')}</button>
    {#each photos as x (x.id)}
      <div class="cell">
        <button class="shot" aria-label={x.name} onclick={() => app.openPhoto(x.id)}><img src={x.thumb} alt="" draggable="false" /></button>
        <span title={x.name}>{x.name} · {day.format(new Date(`${x.date}T12:00`))}</span>
      </div>
    {/each}
  </div>
  <button class="icon close" aria-label={t('Fermer les vues et photos')} title={t('Fermer les vues et photos')} onclick={() => (app.film = false)}><X size={17} /></button>
</section>

<style>
  .film { position: absolute; left: calc((100% - var(--side)) / 2); bottom: 22px; z-index: 14; display: flex; width: min(1100px, 100% - 356px - var(--side)); overflow: hidden; background: var(--panel); border-radius: 20px; box-shadow: var(--isle); transform: translateX(-50%); }
  .strip { flex: 1; display: flex; gap: 14px; min-width: 0; padding: 14px 4px 10px 16px; overflow-x: auto; scrollbar-width: thin; }
  .add { flex: 0 0 112px; display: grid; place-items: center; align-content: center; gap: 6px; height: 96px; padding: 6px 12px; border: 1.5px dashed color-mix(in srgb, var(--soft) 45%, var(--rule)); border-radius: 10px; background: transparent; color: var(--ink); font-size: 14px; font-weight: 600; line-height: 1.3; }
  .add:hover:not(:disabled) { background: var(--panel-2); }
  .cell { position: relative; flex: 0 0 118px; display: grid; align-content: start; gap: 5px; min-width: 0; }
  .view { flex-basis: 150px; }
  .shot { height: 96px; padding: 0; overflow: hidden; border: 0; border-radius: 10px; background: var(--panel-2); }
  .shot img { display: block; width: 100%; height: 100%; object-fit: cover; }
  .on .shot { outline: 3px solid var(--on); outline-offset: 2px; }
  .cell span, .cell input { min-height: 24px; padding: 1px 2px; overflow: hidden; border: 0; background: transparent; font-size: 14px; font-weight: 600; white-space: nowrap; text-overflow: ellipsis; }
  .cell input:hover, .cell input:focus { background: var(--panel-2); }
  .drop { position: absolute; top: 5px; right: 5px; display: grid; place-items: center; width: 26px; height: 26px; padding: 0; border: 0; border-radius: 8px; background: var(--panel); color: var(--ink); }
  .drop:hover { background: var(--st-demolish); color: #fff; }
  .rule { flex: 0 0 1px; height: 118px; background: var(--rule); }
  .close { flex: none; width: 32px; height: 32px; margin: 8px 8px 0 0; color: var(--soft); }
</style>
