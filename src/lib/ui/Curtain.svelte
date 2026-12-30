<script lang="ts">
  import { ChevronsLeftRight } from '@lucide/svelte';
  import type { Project } from '../model/types';
  import { app } from '../state/app.svelte';
  import { t } from '../state/i18n.svelte';
  import { HouseScene, type SceneOptions } from '../three/scene';

  /** Rideau Avant / Après : l'état d'avant, vu par la même caméra, recouvre la gauche de la vue. */
  let { main, options }: { main: HouseScene; options: SceneOptions } = $props();
  let host: HTMLDivElement;
  let box: HTMLDivElement;
  let twin = $state.raw<HouseScene | null>(null);

  $effect(() => {
    let s: HouseScene;
    try {
      s = new HouseScene(host);
    } catch {
      app.compare = false;
      return;
    }
    twin = s;
    main.twin = s;
    main.invalidate();
    return () => {
      main.twin = null;
      s.dispose();
    };
  });
  let frame = 0;
  let latest: () => void;
  $effect(() => {
    const p: Project = app.project;
    const o = { ...options, phase: 'before' as const };
    const s = twin;
    if (!s) return;
    latest = () => {
      if (main.twin !== s) return;
      s.update(p, o);
      main.invalidate();
    };
    frame ||= requestAnimationFrame(() => {
      frame = 0;
      latest();
    });
  });

  function move(e: PointerEvent) {
    const r = box.getBoundingClientRect();
    app.split = Math.max(0.03, Math.min(0.97, (e.clientX - r.left) / r.width));
  }
  function key(e: KeyboardEvent) {
    const step = e.key === 'ArrowLeft' ? -0.02 : e.key === 'ArrowRight' ? 0.02 : 0;
    if (!step) return;
    e.preventDefault();
    e.stopPropagation();
    app.split = Math.max(0.03, Math.min(0.97, app.split + step));
  }
</script>

<div class="curtain" bind:this={box} style={`--at:${app.split * 100}%`}>
  <div class="before" class:night={options.night} bind:this={host}></div>
  <span class="tag left">{t('Avant')}</span><span class="tag">{t('Après')}</span>
  <button class="grip" data-ui role="slider" aria-label={t('Rideau Avant / Après')} aria-valuemin={3} aria-valuemax={97} aria-valuenow={Math.round(app.split * 100)} onkeydown={key}
    onpointerdown={(e) => e.currentTarget.setPointerCapture(e.pointerId)} onpointermove={(e) => e.currentTarget.hasPointerCapture(e.pointerId) && move(e)}><i><ChevronsLeftRight size={22} /></i></button>
</div>

<style>
  .curtain { position: absolute; inset: 0; z-index: 8; overflow: hidden; pointer-events: none; }
  .before { position: absolute; inset: 0; overflow: hidden; background: var(--view3d); clip-path: inset(0 calc(100% - var(--at)) 0 0); }
  .before.night { background: var(--view3d-night); }
  .before :global(canvas) { position: absolute; inset: 0; display: block; }
  .tag { position: absolute; top: 84px; left: calc(var(--at) + 14px); padding: 4px 11px; border-radius: 8px; background: var(--panel); font-size: 14px; font-weight: 650; }
  .tag.left { left: auto; right: calc(100% - var(--at) + 14px); }
  .grip { position: absolute; top: 0; bottom: 0; left: var(--at); width: 44px; padding: 0; border: 0; background: linear-gradient(90deg, transparent 20px, var(--panel) 20px 23px, transparent 23px); cursor: ew-resize; pointer-events: auto; touch-action: none; transform: translateX(-50%); }
  .grip i { position: absolute; top: 46%; left: 0; display: grid; place-items: center; width: 44px; height: 44px; border-radius: 50%; background: var(--on); color: var(--on-ink); box-shadow: var(--isle); }
</style>
