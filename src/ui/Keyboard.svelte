<script lang="ts">
  import { isGap, isWheel, where, type Key } from '../core/board';
  import { PASS, fullName, label } from '../core/keycodes';
  import { app } from './state.svelte';

  const lt = $derived(app.light);
  const keymap = $derived(app.view === 'keymap');
  const layer = $derived(keymap ? app.layer : 0);

  let dragging = false;
  let dragAdd = true;
  let lastPointer = 'mouse';

  function keyAt(node: EventTarget | Element | null): number {
    const button = node instanceof Element ? node.closest<HTMLElement>('.key') : null;
    return button ? Number(button.dataset.i) : -1;
  }

  function onpointerdown(e: PointerEvent) {
    lastPointer = e.pointerType;
    if (app.view !== 'lighting' || e.pointerType === 'touch') return;
    const i = keyAt(e.target);
    if (i < 0) return;
    e.preventDefault();
    app.ensurePerKey();
    dragging = true;
    dragAdd = !app.pick.has(i);
    if (dragAdd) app.startFresh();
    app.togglePick(i, dragAdd);
  }

  function onpointermove(e: PointerEvent) {
    if (!dragging) return;
    const i = keyAt(document.elementFromPoint(e.clientX, e.clientY));
    if (i >= 0 && app.pick.has(i) !== dragAdd) app.togglePick(i, dragAdd);
  }

  function endDrag() {
    if (!dragging) return;
    dragging = false;
    app.settle();
  }

  function click(e: MouseEvent, i: number) {
    if (app.view === 'keymap') {
      app.selectKey(i);
      return;
    }
    if (app.view === 'lighting' && (e.detail === 0 || lastPointer === 'touch') && app.ensurePerKey()) {
      const on = !app.pick.has(i);
      if (on) app.startFresh();
      app.togglePick(i, on);
      app.settle();
    }
  }

  function onkeydown(e: KeyboardEvent) {
    if (e.target instanceof HTMLElement && e.target.id === 'cfgname') return;
    app.press(e.code);
  }
</script>

<svelte:window
  onpointerup={endDrag}
  onpointercancel={endDrag}
  {onkeydown}
  onkeyup={(e) => app.release(e.code)}
  onblur={() => app.releaseAll()}
/>

{#snippet keycap(k: Key)}
  {@const code = app.map[layer][k.i]}
  {@const pass = code === PASS}
  {@const shown = pass ? app.map[0][k.i] : code}
  {@const text = label(shown)}
  {@const picked = app.perKey && app.pick.has(k.i)}
  <button
    type="button"
    class="key"
    class:lit={app.isLit(k.i)}
    class:sel={keymap ? k.i === app.sel : picked}
    class:changed={keymap && code !== app.defaults[layer][k.i]}
    class:hit={app.hits.has(k.i)}
    data-i={k.i}
    style:--w={k.w}
    style:--x={k.x}
    style:--k={lt.keys[k.i]}
    aria-label="{fullName(shown)}{pass ? ' (pass through)' : ''}, {where(k)}{picked ? ', selected' : ''}"
    onclick={(e) => click(e, k.i)}
  >
    <span class="cap" class:pass><span class="txt" data-t={text}>{text}</span></span>
  </button>
{/snippet}

<div class="deck" hidden={app.view === 'device'}>
  <div class="stage">
    <div
      class="board"
      id="board"
      data-fx={lt.fx}
      data-click={app.view === 'device' ? '0' : '1'}
      style:--led={lt.fx === 'wave' ? '#ff8a00' : lt.color}
      style:--led-a={(lt.bri / 100).toFixed(2)}
      style:--spd="{((11 - lt.spd) * 0.6).toFixed(1)}s"
      style:--main={app.layout.mainUnits}
      {onpointerdown}
      {onpointermove}
    >
      <div class="main">
        {#each app.layout.rows as row, r (r)}
          <div class="row">
            {#each row as it, n (n)}
              {#if isGap(it)}
                <span class="sp" style:--w={it.gap}></span>
              {:else}
                {@render keycap(it)}
              {/if}
            {/each}
          </div>
          {#if r === 0}<div class="vgap"></div>{/if}
        {/each}
      </div>
      <div class="side">
        {#each app.layout.side as it, n (n)}
          {#if isWheel(it)}
            <div class="wheel" title="Volume wheel (mapping comes later)"><i></i></div>
          {:else}
            {@render keycap(it)}
          {/if}
          {#if n === 0}<div class="vgap"></div>{/if}
        {/each}
      </div>
    </div>
  </div>
  <p class="sub" id="lastkey">{app.lastKey}</p>
</div>

<style>
  .deck {
    position: relative;
    isolation: isolate;
    margin-bottom: var(--5);
  }
  .stage {
    max-width: 100%;
    overflow-x: auto;
    border-radius: var(--r3);
    box-shadow: var(--shadow-2);
  }

  .board {
    --u: var(--key);
    --led-a: 1;
    --spd: 3s;
    position: relative;
    display: flex;
    isolation: isolate;
    width: var(--board);
    padding: var(--4);
    border: 1px solid var(--line-2);
    border-radius: var(--r3);
    background: linear-gradient(180deg, #fdfdfe, #edf0f3);
    box-shadow: inset 0 1px 0 #fff;
  }
  .board::before {
    content: '';
    position: absolute;
    inset: 0;
    z-index: -1;
    border-radius: inherit;
    pointer-events: none;
    background-image: var(--grain);
    opacity: 0.22;
  }
  #lastkey {
    margin-top: var(--3);
  }
  .main {
    flex: none;
    width: calc(var(--u) * var(--main));
  }
  .vgap {
    flex: none;
    height: calc(var(--u) / 2);
  }
  .side {
    flex: none;
    width: var(--u);
    display: flex;
    flex-direction: column;
  }
  .row {
    display: flex;
    height: var(--u);
  }
  .sp {
    flex: none;
    width: calc(var(--u) * var(--w));
  }

  .key {
    --c: var(--led);
    -webkit-appearance: none;
    appearance: none;
    position: relative;
    flex: none;
    width: calc(var(--u) * var(--w));
    height: var(--u);
    padding: 2px;
    border: 0;
    border-radius: var(--r1);
    background: none;
    cursor: default;
  }
  .board[data-click='1'] .key {
    cursor: pointer;
  }
  .cap {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    height: 100%;
    overflow: hidden;
    border: 1px solid rgb(16 24 29 / 0.2);
    border-radius: var(--r1);
    background: linear-gradient(180deg, #e9edf0, #d3dadf);
    box-shadow:
      inset 0 1px 0 rgb(255 255 255 / 0.75),
      0 1px 1px rgb(16 24 29 / 0.06);
    font-size: var(--fs-2);
    font-weight: var(--leg-wt);
    line-height: 1;
    white-space: nowrap;
    transition:
      box-shadow 0.12s,
      border-color 0.12s;
  }

  .txt {
    position: relative;
    color: var(--leg);
    text-decoration-color: var(--orange);
  }
  .txt::after {
    content: attr(data-t);
    position: absolute;
    left: 0;
    top: 0;
    color: var(--c);
    -webkit-text-stroke: 0.03em var(--c);
    opacity: var(--led-a);
  }
  .key::before {
    content: '';
    position: absolute;
    inset: 2px;
    z-index: -1;
    pointer-events: none;
    border-radius: var(--r1);
    box-shadow:
      0 0 0.35rem color-mix(in srgb, var(--c) 70%, transparent),
      0 0 1rem 0.15rem color-mix(in srgb, var(--c) 40%, transparent);
    opacity: var(--led-a);
  }
  .cap.pass .txt {
    font-style: italic;
  }
  .key.changed .txt {
    text-decoration: underline;
    text-decoration-thickness: 2px;
    text-underline-offset: 0.2em;
    font-weight: 800;
  }
  .board[data-click='1'] .key:hover .txt,
  .key.sel .txt,
  .key.hit .txt {
    color: var(--ink);
  }
  .board[data-click='1'] .key:hover .cap {
    border-color: var(--cyan);
  }
  .key.sel .cap,
  .board[data-click='1'] .key.sel:hover .cap {
    border-color: var(--ink);
    box-shadow:
      inset 0 0 0 1px var(--ink),
      0 2px 5px rgb(16 24 29 / 0.22);
  }
  .key.hit .cap {
    background: linear-gradient(180deg, #d3dadf, #bcc6cc);
    border-color: var(--cyan);
    box-shadow: 0 0 0.6rem rgb(25 176 208 / 0.5);
  }

  .board[data-fx='perkey'] .key {
    --c: var(--k);
  }
  .key:not(.lit) .txt::after,
  .key:not(.lit)::before {
    display: none;
  }
  .board[data-fx] .key.lit .txt {
    color: color-mix(in srgb, var(--leg) calc((1 - var(--led-a)) * 100%), transparent);
  }
  .board[data-fx='breathe'] .txt::after,
  .board[data-fx='breathe'] .key::before {
    animation: breathe var(--spd) ease-in-out infinite;
  }
  .board[data-fx='breathe'] .key.lit .txt {
    animation: legend-breathe var(--spd) ease-in-out infinite;
  }
  .board[data-fx='wave'] .txt::after,
  .board[data-fx='wave'] .key::before {
    animation: hue var(--spd) linear infinite;
    animation-delay: calc(var(--x) * var(--spd) / -16);
  }
  @keyframes breathe {
    0%,
    100% {
      opacity: 0;
    }
    50% {
      opacity: var(--led-a);
    }
  }
  @keyframes legend-breathe {
    0%,
    100% {
      color: var(--leg);
    }
    50% {
      color: color-mix(in srgb, var(--leg) calc((1 - var(--led-a)) * 100%), transparent);
    }
  }
  @keyframes hue {
    from {
      filter: hue-rotate(0);
    }
    to {
      filter: hue-rotate(360deg);
    }
  }

  .wheel {
    flex: none;
    height: var(--u);
    padding: calc(var(--u) / 4) 2px;
  }
  .wheel i {
    display: block;
    height: 100%;
    border: 1px solid rgb(16 24 29 / 0.2);
    border-radius: var(--r1);
    background:
      repeating-linear-gradient(90deg, rgb(16 24 29 / 0.28) 0 1px, transparent 1px 4px),
      linear-gradient(180deg, #e9edf0, #d3dadf);
  }

  @media (prefers-reduced-motion: reduce) {
    .txt,
    .txt::after,
    .key::before {
      animation: none !important;
    }
  }
</style>