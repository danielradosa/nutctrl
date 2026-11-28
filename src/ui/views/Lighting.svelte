<script lang="ts">
  import {
    EFFECTS,
    LIGHTS,
    QUICK_SETS,
    lightLabel,
    lightName,
    tally,
    usesColor,
    usesSpeed,
    type Effect,
  } from '../../core/lighting';
  import { colourGroup, setGroup } from '../../core/selection';
  import { app } from '../state.svelte';

  const lt = $derived(app.light);
  const count = $derived(app.pick.size);
  const used = $derived(tally(lt.keys));

  const plural = (n: number) => `${n} key${n === 1 ? '' : 's'}`;

  const hint = $derived(
    lt.fx === 'reactive'
      ? 'Reactive lights a key while you hold it. Try typing.'
      : lt.fx === 'off'
        ? 'Lights are off. Pick an effect, or click keys on the board to colour them one by one.'
        : lt.fx === 'perkey'
          ? app.notice
          : 'Click keys on the board to colour them one by one instead.',
  );

  const status = $derived(
    !count
      ? 'Select at least one key first.'
      : app.fresh
        ? `${plural(count)} set to ${lightName(app.last)}.`
        : `Pick a colour for ${plural(count)}.`,
  );

  let other = $state('#000000');
  let pickerStep = false;
  $effect(() => {
    if (app.fresh && app.last) other = app.last;
  });

  function onOther(e: Event & { currentTarget: HTMLInputElement }) {
    other = e.currentTarget.value;
    pickerStep = app.applyColor(other, pickerStep) || pickerStep;
  }
</script>

<section class="stack" hidden={app.view !== 'lighting'}>
  <div class="panel">
    <div class="phead">
      <div>
        <h3>Whole board</h3>
        <p class="sub">{hint}</p>
      </div>
    </div>
    <div class="form">
      <div class="field">
        <label class="flabel" for="fx">Effect</label>
        <select id="fx" value={lt.fx} onchange={(e) => app.setEffect(e.currentTarget.value as Effect)}>
          {#each EFFECTS as [id, name] (id)}
            <option value={id}>{name}</option>
          {/each}
        </select>
      </div>
      <div class="field" hidden={lt.fx === 'off'}>
        <label class="flabel" for="bri">Brightness</label>
        <div class="wrap">
          <input
            type="range"
            id="bri"
            min="0"
            max="100"
            step="5"
            value={lt.bri}
            oninput={(e) => app.setBrightness(+e.currentTarget.value)}
          />
          <span class="val">{lt.bri}%</span>
        </div>
      </div>
      <div class="field" hidden={!usesColor(lt.fx)}>
        <label class="flabel" for="color">Colour</label>
        <div class="wrap">
          <input type="color" id="color" value={lt.color} oninput={(e) => app.setColor(e.currentTarget.value)} />
          <span class="val">{lt.color}</span>
        </div>
      </div>
      <div class="field" hidden={!usesSpeed(lt.fx)}>
        <label class="flabel" for="spd">Speed</label>
        <div class="wrap">
          <input
            type="range"
            id="spd"
            min="1"
            max="10"
            step="1"
            value={lt.spd}
            oninput={(e) => app.setSpeed(+e.currentTarget.value)}
          />
          <span class="val">{lt.spd} of 10</span>
        </div>
      </div>
    </div>
  </div>

  <div class="two" id="perkey" hidden={lt.fx !== 'perkey'}>
    <div class="panel step">
      <h3><span class="num">1</span>Select keys</h3>
      <p class="sub">Click or drag keys on the board. Click a selected key to deselect it; its colour stays.</p>
      <div class="field">
        <span class="flabel">Quick select</span>
        <div class="opts" role="group" aria-label="Quick select" id="sets">
          {#each QUICK_SETS as set, n (set.name)}
            <label>
              <input type="checkbox" checked={app.act.has(setGroup(n))} onchange={() => app.toggleGroup(setGroup(n))} />
              {set.name}
            </label>
          {/each}
        </div>
      </div>
      <div class="field">
        <span class="flabel">By colour</span>
        <div class="opts" role="group" aria-label="Select by colour" id="inuse">
          {#each used as { color, count: n } (color)}
            <label>
              <input
                type="checkbox"
                checked={app.act.has(colourGroup(color))}
                onchange={() => app.toggleGroup(colourGroup(color))}
              />
              <span class="chip" style:background={color}></span>
              {lightLabel(color)} ({n})
            </label>
          {:else}
            <span class="sub">No keys have a colour yet.</span>
          {/each}
        </div>
      </div>
      <div class="foot">
        <strong id="selcount">{count ? `${plural(count)} selected` : 'No keys selected'}</strong>
        <button class="ghost" id="selnone" disabled={!count} onclick={() => app.clearSelection()}>Deselect all</button>
      </div>
    </div>

    <div class="panel step">
      <h3><span class="num">2</span>Pick a colour</h3>
      <p class="sub">
        A colour applies as soon as you pick it. After that, clicking another key starts a new selection.
      </p>
      <div class="field">
        <span class="flabel">Colour</span>
        <div class="wrap" class:wait={!count}>
          <span class="wrap" id="swatches">
            {#each LIGHTS as [name, hex] (hex)}
              <button
                type="button"
                class="sw"
                style:background={hex}
                style:--swc={hex}
                title={name}
                aria-label={name}
                aria-pressed={app.fresh && app.last === hex ? 'true' : 'false'}
                disabled={!count}
                onclick={() => app.applyColor(hex)}
              ></button>
            {/each}
          </span>
          <label class="other" for="pkcolor">
            Other
            <input
              type="color"
              id="pkcolor"
              value={other}
              disabled={!count}
              oninput={onOther}
              onchange={() => (pickerStep = false)}
            />
          </label>
          <button
            id="nolight"
            aria-pressed={app.fresh && app.last === null ? 'true' : 'false'}
            disabled={!count}
            onclick={() => app.applyColor(null)}
          >
            No light
          </button>
        </div>
      </div>
      <div class="foot">
        <span id="pickmsg">{status}</span>
        <button class="ghost" id="undo" disabled={!app.canUndo} onclick={() => app.undoColor()}>
          Undo last colour
        </button>
      </div>
    </div>
  </div>
</section>

<style>
  .form {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--4) var(--6);
  }
  .field select {
    min-width: 12rem;
  }
  .val {
    min-width: 3.25rem;
    font-size: var(--fs-1);
    color: var(--muted);
    font-variant-numeric: tabular-nums;
  }

  .two {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(24rem, 100%), 1fr));
    gap: var(--4);
  }
  .step {
    display: flex;
    flex-direction: column;
    gap: var(--4);
    min-width: 0;
  }
  .step > .sub {
    margin-top: calc(-1 * var(--3));
  }
  .num {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 1.375rem;
    height: 1.375rem;
    border-radius: 50%;
    background: var(--cyan-tint);
    color: var(--cyan);
    font-size: var(--fs-1);
    font-weight: 700;
  }
  .foot {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--3);
    min-height: 2.5rem;
    margin-top: auto;
    padding: var(--1) var(--1) var(--1) var(--3);
    border-radius: var(--r2);
    background: var(--sunken);
  }
  .foot > :first-child {
    flex: 1 1 0;
    min-width: 0;
  }
  .foot button {
    flex: none;
  }

  #swatches {
    gap: 0.375rem;
  }
  .sw {
    -webkit-appearance: none;
    appearance: none;
    flex: none;
    width: 1.75rem;
    height: 1.75rem;
    padding: 0;
    border: 0;
    border-radius: var(--r1);
    box-shadow: inset 0 0 0 1px rgb(16 24 29 / 0.22);
    cursor: pointer;
    transition:
      transform 0.1s,
      box-shadow 0.12s;
  }
  .sw:hover:not(:disabled) {
    transform: translateY(-1px);
    box-shadow:
      inset 0 0 0 1px rgb(16 24 29 / 0.35),
      0 6px 12px -6px var(--swc);
  }
  .sw[aria-pressed='true'] {
    box-shadow:
      0 0 0 2px var(--surface),
      0 0 0 3.5px var(--ink),
      0 6px 16px -4px var(--swc);
  }
  .sw:disabled {
    cursor: not-allowed;
  }
  .other {
    display: inline-flex;
    align-items: center;
    gap: var(--2);
    margin-left: var(--2);
    font-size: var(--fs-1);
    font-weight: 600;
    color: var(--muted);
  }
  .wait {
    opacity: 0.45;
  }

  @media (max-width: 56rem) {
    .form,
    .two {
      grid-template-columns: minmax(0, 1fr);
    }
  }
</style>