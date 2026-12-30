<script lang="ts">
  import { ChevronLeft, ChevronRight, X } from '@lucide/svelte';
  import type { PDFDocumentProxy } from 'pdfjs-dist';
  import { onMount } from 'svelte';
  import { openPdf, pdfPage, type PdfPage } from '../exchange/pdf';
  import { app } from '../state/app.svelte';
  import { t } from '../state/i18n.svelte';

  const SCALES = [20, 25, 50, 75, 100, 125, 150, 200, 250, 500];
  let box: HTMLDialogElement;
  let doc = $state.raw<PDFDocumentProxy | null>(null);
  let page = $state.raw<PdfPage | null>(null);
  let number = $state(1);
  let scale = $state(0);
  const close = () => {
    app.dialog = null;
    app.pdf = null;
  };
  const metres = (v: number) => `${v.toFixed(1).replace('.', ',')} m`;

  async function show(n: number) {
    number = n;
    page = null;
    try {
      const next = await pdfPage(doc!, n);
      if (n !== number) return;
      page = next;
      scale = SCALES.includes(next.scale ?? 0) ? next.scale! : 0;
    } catch {
      app.notify(t('Cette page est illisible.'), 'err');
    }
  }
  onMount(() => {
    box.showModal();
    let gone = false;
    void openPdf(app.pdf!.data).then(
      (d) => {
        if (gone) return void d.loadingTask.destroy();
        doc = d;
        void show(1);
      },
      (e: Error) => {
        app.notify(t(e.message), 'err');
        close();
      },
    );
    return () => {
      gone = true;
      void doc?.loadingTask.destroy();
    };
  });
  function lay() {
    if (!page) return;
    app.layPlan(page, scale ? page.paper * scale : undefined);
    close();
  }
</script>

<dialog bind:this={box} oncancel={(e) => { e.preventDefault(); close(); }} aria-label={t('Importer un plan PDF')}>
  <div class="dlg">
    <div class="rowb"><h2>{t('Importer un plan PDF')}</h2><button class="icon" aria-label={t('Fermer')} onclick={close}><X size={16} /></button></div>
    <div class="sheet" aria-busy={!page}>
      {#if page}<img src={page.src} alt={`${t('Page')} ${number}`} />{:else}<p class="muted" role="status">{t('Lecture du fichier…')}</p>{/if}
    </div>
    {#if doc && doc.numPages > 1}
      <div class="turn">
        <button class="icon" aria-label={t('Page précédente')} disabled={number === 1} onclick={() => show(number - 1)}><ChevronLeft size={18} /></button>
        <span>{t('Page')} {number} / {doc.numPages}</span>
        <button class="icon" aria-label={t('Page suivante')} disabled={number === doc.numPages} onclick={() => show(number + 1)}><ChevronRight size={18} /></button>
      </div>
    {/if}
    <label class="field"><span>{t('Échelle du plan')}</span>
      <select bind:value={scale}><option value={0}>{t('Je ne sais pas')}</option>{#each SCALES as s}<option value={s}>1:{s}</option>{/each}</select>
    </label>
    <p class="muted">{#if scale && page}{t('La feuille couvrira')} {metres(page.paper * scale)} × {metres((page.paper * scale) / page.aspect)}.{:else}{t('Vous réglerez l’échelle en glissant sur une longueur connue.')}{/if}</p>
    <div class="end"><button class="btn primary" disabled={!page} onclick={lay}>{t('Poser sous le plan')}</button></div>
  </div>
</dialog>

<style>
  .dlg { display: grid; gap: 12px; width: min(560px, 88vw); padding: 16px; }
  h2 { margin: 0; font-size: 18px; }
  p { margin: 0; }
  .sheet { display: grid; place-items: center; height: min(46vh, 420px); padding: 12px; background: var(--panel-2); }
  .sheet img { max-width: 100%; max-height: 100%; min-height: 0; background: #fff; box-shadow: 0 1px 3px rgb(20 32 48 / 0.22); }
  .turn { display: flex; align-items: center; justify-content: center; gap: 10px; }
  .end { display: flex; justify-content: flex-end; }
</style>
