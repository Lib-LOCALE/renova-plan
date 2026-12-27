<script lang="ts">
  import { Compass, X } from '@lucide/svelte';
  import { app } from '../state/app.svelte';
  import { t } from '../state/i18n.svelte';

  const list = app.news;
  let at = $state(0);
  const item = $derived(list[at]);
  const last = $derived(at === list.length - 1);
  const close = () => (app.dialog = null);
  function keys(e: KeyboardEvent) {
    if (e.key === 'ArrowRight' && !last) at++;
    if (e.key === 'ArrowLeft' && at) at--;
  }
</script>

<svelte:window onkeydown={keys} />

<div class="news">
  <header><h2>{t('Nouveautés')}</h2><span class="v">v{item.version}</span><button aria-label={t('Fermer')} onclick={close}><X size={18} /></button></header>
  {#key at}
    <div class="body">
      <div class="art" aria-hidden="true">
        <svg viewBox="0 0 320 200" fill="none" stroke-linecap="round" stroke-linejoin="round">
          {#if item.art === 'sun'}
            <circle cx="160" cy="100" r="84" class="thin" />
            <path d="M89 55A84 84 0 1 0 231 55" class="arc" />
            <path d="M126 76l22-20h62v50l-22 22z" class="shade" />
            <path d="M190 142l16-15a13 13 0 0 1 18 18l-16 15z" class="shade" />
            <rect x="126" y="76" width="62" height="52" class="r1 wall" /><path d="M158 76v52M158 102h30" class="wall" />
            <circle cx="196" cy="151" r="13" class="leaf" />
            <path d="M101 159L160 100" class="ray" />
            <circle cx="101" cy="159" r="14" class="halo" /><circle cx="101" cy="159" r="7" class="disc" />
            <text x="160" y="12">N</text>
          {:else if item.art === 'dims'}
            <rect x="82" y="52" width="92" height="104" class="r1" /><rect x="174" y="52" width="74" height="58" class="r2" /><rect x="174" y="110" width="74" height="46" class="r3" />
            <path d="M82 52h166v104H82zM174 52v104M174 110h74" class="wall" />
            <path d="M82 30h166M82 24v12M248 24v12M58 52v104M52 52h12M52 156h12" class="dim" />
            <g class="num"><text x="165" y="22">8,30 m</text><text transform="translate(44 104) rotate(-90)">5,20 m</text><text x="128" y="146" class="in">4,60</text><text x="211" y="102" class="in">3,70</text></g>
          {:else}
            <path d="M160 40l66 33-66 33-66-33z" class="r2" /><path d="M94 73l66 33v22L94 95z" class="side" /><path d="M226 73l-66 33v22l66-33z" class="side dark" />
            <path d="M160 40l66 33-66 33-66-33zM94 73v22l66 33 66-33V73M160 106v22M127 56.5l66 33" class="line" />
            <g class="float"><rect x="14" y="12" width="78" height="20" rx="7" /><rect x="118" y="12" width="84" height="20" rx="7" /><rect x="240" y="12" width="66" height="20" rx="7" /><rect x="52" y="150" width="216" height="38" rx="11" /></g>
            <rect x="121" y="15" width="27" height="14" rx="5" class="on" />
            {#each ['r1', 'r2', 'r3', 'leaf', 'r1', 'r2', 'r3'] as c, i}<rect x={62 + i * 28.5} y="159" width="22" height="20" rx="5" class={c} />{/each}
          {/if}
        </svg>
      </div>
      <div class="copy" aria-live="polite"><h3>{t(item.title)}</h3><p>{t(item.text)}</p><span class="where"><Compass size={15} />{t(item.where)}</span></div>
    </div>
  {/key}
  <footer>
    {#if list.length > 1}
      <div class="bars">{#each list as n, i (n.version)}<button class:past={i < at} aria-label={t(n.title)} aria-current={i === at} onclick={() => (at = i)}><i></i></button>{/each}</div>
      <span class="count">{at + 1} / {list.length}</span>
      <button class="btn" disabled={!at} onclick={() => at--}>{t('Précédent')}</button>
    {/if}
    <!-- svelte-ignore a11y_autofocus -->
    <button class="btn primary" autofocus onclick={() => (last ? close() : at++)}>{last ? t('C’est compris') : t('Suivant')}</button>
  </footer>
</div>

<style>
  .news { width: min(700px, 94vw); overflow: hidden; border-radius: 17px; }
  header { display: flex; align-items: center; gap: 10px; height: 50px; padding: 0 9px 0 20px; background: var(--bar); color: var(--bar-ink); }
  h2 { font-size: 16px; }
  .v { padding: 2px 9px; border-radius: 8px; background: var(--bar-2); font-size: 12.5px; font-weight: 600; font-variant-numeric: tabular-nums; }
  header button { display: grid; place-items: center; width: 34px; height: 34px; margin-left: auto; border: 0; border-radius: 9px; background: transparent; color: inherit; }
  header button:hover { background: var(--bar-2); }
  .body { display: grid; grid-template-columns: 1.15fr 1fr; gap: 24px; padding: 22px; animation: swap 0.18s ease-out; }
  @keyframes swap { from { opacity: 0; transform: translateY(6px); } }
  .art { aspect-ratio: 16 / 10; overflow: hidden; border: 1px solid var(--rule); border-radius: 12px; background: var(--plan-sheet); }
  .art svg { display: block; width: 100%; height: 100%; }
  .copy { display: flex; flex-direction: column; justify-content: center; gap: 11px; min-width: 0; }
  h3 { margin: 0; font-size: 20px; line-height: 1.25; letter-spacing: -0.015em; }
  .copy p { margin: 0; line-height: 1.5; }
  .where { display: inline-flex; align-items: center; align-self: flex-start; gap: 7px; padding: 6px 10px; border-radius: 9px; background: var(--panel-2); font-size: 13px; }
  .where :global(svg) { flex: none; color: var(--accent); }
  footer { display: flex; align-items: center; justify-content: flex-end; gap: 9px; padding: 12px 20px; border-top: 1px solid var(--rule); background: var(--panel-2); }
  .bars { display: flex; }
  .bars button { padding: 10px 3px; border: 0; background: none; }
  .bars i { display: block; width: 28px; height: 4px; border-radius: 2px; background: color-mix(in srgb, var(--soft) 35%, transparent); transition: background 0.15s; }
  .bars .past i { background: color-mix(in srgb, var(--accent) 45%, transparent); }
  .bars [aria-current='true'] i { background: var(--accent); }
  .count { margin-right: auto; color: var(--soft); font-size: 13px; font-weight: 600; font-variant-numeric: tabular-nums; }
  .thin { stroke: var(--plan-soft); opacity: 0.4; }
  .arc { stroke: var(--sun-arc); stroke-width: 4; }
  .shade { fill: #1e3556; opacity: 0.22; }
  :global([data-theme='dark']) .shade, :global([data-theme='dracula']) .shade { fill: #000; opacity: 0.45; }
  .wall { stroke: var(--plan-ink); stroke-width: 4; }
  .leaf { fill: #7fb374; stroke: #35692d; stroke-width: 1.5; }
  .ray { stroke: var(--sun-arc); stroke-dasharray: 5 5; stroke-width: 1.5; }
  .halo { fill: var(--sun-arc); opacity: 0.3; }
  .disc { fill: var(--sun-arc); }
  text { fill: var(--plan-ink); font-size: 12px; font-weight: 700; text-anchor: middle; }
  .in { font-size: 11px; font-weight: 600; }
  .dim { stroke: var(--accent); stroke-width: 1.6; }
  .r1 { fill: #d9c795; }
  .r2 { fill: #93c4b7; }
  .r3 { fill: #b7acd2; }
  .num .in { fill: #20282f; }
  .side { fill: #e9dcc8; }
  .side.dark { fill: #cbb99e; }
  .line { stroke: #20282f; stroke-width: 2; }
  .float { fill: var(--panel); stroke: var(--rule); }
  .on { fill: var(--on); }
  @media (max-width: 620px) { .body { grid-template-columns: 1fr; gap: 14px; padding: 16px; } }
  @media (prefers-reduced-motion: reduce) { .body { animation: none; } .bars i { transition: none; } }
</style>
