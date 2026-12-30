<script lang="ts">
  import { ChevronLeft, ChevronRight, MapPin, Trash2, X } from '@lucide/svelte';
  import { onMount } from 'svelte';
  import type { Photo } from '../model/types';
  import { byDate } from '../model/views';
  import { app } from '../state/app.svelte';
  import { t } from '../state/i18n.svelte';

  let box: HTMLDialogElement;
  const list = $derived(byDate(app.project.photos));
  const at = $derived(list.findIndex((x) => x.id === app.photoId));
  const photo = $derived(list[at]);
  const close = () => (app.dialog = null);
  const set = (fn: (x: Photo) => void) => app.commit((p) => fn(p.photos!.find((x) => x.id === photo.id)!));
  onMount(() => {
    box.showModal();
    return () => box.close();
  });
  $effect(() => {
    if (!photo) close();
  });
  const go = (step: number) => {
    const next = list[at + step];
    if (next) app.photoId = next.id;
  };
  function key(e: KeyboardEvent) {
    if ((e.target as HTMLElement).closest('input,textarea')) return;
    if (e.key === 'ArrowLeft') go(-1);
    if (e.key === 'ArrowRight') go(1);
  }
  function remove() {
    const id = photo.id;
    app.commit((p) => (p.photos = p.photos?.filter((x) => x.id !== id)));
    close();
    app.notify(t('Photo retirée, Ctrl+Z pour revenir'));
  }
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<dialog bind:this={box} oncancel={(e) => { e.preventDefault(); close(); }} onkeydown={key} aria-label={t('Photo de chantier')}>
  {#if photo}
    <div class="dlg">
      <div class="big">
        <img src={app.pictures[photo.id] ?? photo.thumb} alt={photo.name} />
        {#if list.length > 1}
          <button class="icon prev" aria-label={t('Photo précédente')} disabled={at === 0} onclick={() => go(-1)}><ChevronLeft size={20} /></button>
          <button class="icon next" aria-label={t('Photo suivante')} disabled={at === list.length - 1} onclick={() => go(1)}><ChevronRight size={20} /></button>
        {/if}
      </div>
      <div class="info">
        <div class="rowb"><h2>{t('Photo de chantier')}</h2><button class="icon" aria-label={t('Fermer')} onclick={close}><X size={16} /></button></div>
        {#key photo.id}
          <label class="field"><span>{t('Nom')}</span><input type="text" value={photo.name} onchange={(e) => { const v = e.currentTarget.value.trim(); if (v) set((x) => (x.name = v)); }} /></label>
          <label class="field"><span>{t('Date')}</span><input class="date" type="date" value={photo.date} onchange={(e) => { const v = e.currentTarget.value; if (v) set((x) => (x.date = v)); }} /></label>
          <label class="field note"><span>{t('Note')}</span><textarea value={photo.note ?? ''} onchange={(e) => { const v = e.currentTarget.value; set((x) => (x.note = v || undefined)); }}></textarea></label>
        {/key}
        <button class="btn primary" onclick={() => app.startPin(photo.id)}><MapPin size={16} />{t(photo.at ? 'Changer d’endroit' : 'Épingler sur le plan')}</button>
        <button class="btn danger" onclick={remove}><Trash2 size={15} />{t('Retirer')}</button>
      </div>
    </div>
  {/if}
</dialog>

<style>
  dialog { max-width: 94vw; overflow: hidden; }
  .dlg { display: grid; grid-template-columns: minmax(0, 1fr) 280px; width: min(1080px, 92vw); height: min(680px, 84vh); }
  .big { position: relative; display: grid; place-items: center; min-height: 0; background: var(--panel-2); }
  .big img { width: 100%; height: 100%; min-height: 0; object-fit: contain; }
  .big .icon { position: absolute; top: 50%; background: var(--panel); transform: translateY(-50%); }
  .prev { left: 12px; }
  .next { right: 12px; }
  .info { display: flex; flex-direction: column; gap: 12px; padding: 14px 16px 16px; }
  .date { width: 100%; min-height: 36px; padding: 4px 8px; border: 1px solid var(--rule); border-radius: 8px; background: var(--panel); }
  .note { flex: 1; grid-template-rows: auto 1fr; }
  .note textarea { resize: none; }
</style>
