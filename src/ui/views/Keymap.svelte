<script lang="ts">
  import { where } from '../../core/board';
  import { GROUPS, KC, fullName, label } from '../../core/keycodes';
  import { app } from '../state.svelte';

  const current = $derived(app.sel == null ? null : app.map[app.layer][app.sel]);
  const original = $derived(app.sel == null ? null : app.defaults[app.layer][app.sel]);
  const key = $derived(app.sel == null ? null : app.keys[app.sel]);
  const fixed = $derived(app.isFixed(app.sel));
</script>

<section class="panel" hidden={app.view !== 'keymap'}>
  <div class="phead">
    <div>
      <h3>Assign a key</h3>
      <p class="sub">
        {#if key && current && original}
          <strong>{fullName(current)}</strong>{where(key)} · {key.w}u wide · {fixed
            ? 'fixed by the keyboard'
            : `default ${label(original)}`}
        {:else}
          <strong>No key selected</strong>Click a key on the board to remap it. Click it again to deselect it.
        {/if}
      </p>
    </div>
    <button class="ghost" disabled={current === original} onclick={() => app.resetKey()}>Reset this key</button>
  </div>

  <div class="opts groups" role="radiogroup" aria-label="Keycode group">
    {#each GROUPS as g, i (g.name)}
      <label>
        <input type="radio" name="group" value={i} checked={i === app.group} onchange={() => app.setGroup(i)} />
        {g.name}
      </label>
    {/each}
  </div>

  <div class="codes">
    {#each GROUPS[app.group].ids as id (id)}
      <button
        type="button"
        title={KC[id].name}
        aria-label={KC[id].name}
        aria-pressed={id === current ? 'true' : 'false'}
        disabled={app.sel == null || fixed}
        onclick={() => app.assign(id)}
      >
        {KC[id].label}
      </button>
    {/each}
  </div>
</section>

<style>
  .groups {
    margin-bottom: var(--4);
  }
  .codes {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(2.75rem, 1fr));
    gap: 0.375rem;
  }
  .codes button {
    height: 2.25rem;
    padding: 0 var(--1);
    border-radius: var(--r1);
    background: var(--sunken);
    box-shadow: none;
    font-weight: 600;
  }
  .codes button:hover:not(:disabled) {
    background: var(--surface);
  }
</style>