<script lang="ts">
  import { app } from '../state/app.svelte';
  import { editor, type ViewAdapter } from '../state/editor.svelte';

  let { view }: { view: ViewAdapter } = $props();
  const pins = $derived.by(() => {
    void editor.tick;
    if (!app.film || !view.host) return [];
    return (app.project.photos ?? []).flatMap((x) => {
      const q = x.at && x.level === app.level ? view.toScreen(x.at, 0) : null;
      return q ? [{ id: x.id, name: x.name, thumb: x.thumb, ...q }] : [];
    });
  });
</script>

{#each pins as p (p.id)}<button class="pin" data-ui style={`left:${p.x}px;top:${p.y}px`} title={p.name} aria-label={p.name} onclick={() => app.openPhoto(p.id)}><img src={p.thumb} alt="" draggable="false" /></button>{/each}

<style>
  .pin { position: absolute; z-index: 9; width: 48px; height: 48px; padding: 0; overflow: hidden; border: 3px solid var(--panel); border-radius: 50%; background: var(--panel); box-shadow: var(--isle); transform: translate(-50%, -50%); }
  .pin:hover { border-color: var(--on); }
  img { display: block; width: 100%; height: 100%; border-radius: 50%; object-fit: cover; }
</style>
