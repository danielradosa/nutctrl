<script lang="ts">
  import { app } from './state.svelte';

  let nameBox: HTMLInputElement;
  let copyBox: HTMLTextAreaElement;
  let copyText = $state('');

  const renaming = $derived(app.naming === 'rename');

  const status = $derived(
    app.dirty
      ? { s: 'dirty', text: 'Unsaved changes' }
      : app.onEmpty
        ? { s: 'none', text: 'No changes' }
        : { s: 'saved', text: 'Saved' },
  );

  const hint = $derived.by(() => {
    if (app.flash) return app.flash;
    if (renaming) return 'Type the new name for this config.';
    if (app.naming) return app.onEmpty ? 'Name the new config. Empty itself never changes.' : 'Name the new config.';
    if (app.onEmpty) {
      return app.dirty
        ? 'Empty never changes: Save makes a new config.'
        : 'Empty is the built-in starting point: default keys, lights off.';
    }
    return app.dirty ? 'Save or discard before switching configs.' : 'Configs are kept in this browser for now.';
  });

  $effect(() => {
    if (app.naming) {
      nameBox.focus();
      nameBox.select();
    }
  });

  function onNameKey(e: KeyboardEvent) {
    if (e.key === 'Enter') app.submitName();
    else if (e.key === 'Escape') app.closeNaming();
  }

  async function copy() {
    const json = app.exportJson();
    try {
      await navigator.clipboard.writeText(json);
      app.flash = 'Copied.';
    } catch {
      copyText = json;
      app.flash = 'Copy it from the box below.';
      requestAnimationFrame(() => copyBox.select());
    }
  }
</script>

<div class="cfg">
  <div class="bar">
    <label class="flabel" for="cfg">Config</label>
    <select
      id="cfg"
      value={String(app.store.current)}
      disabled={app.dirty}
      onchange={(e) => app.switchConfig(+e.currentTarget.value)}
    >
      <option value="-1">{app.empty.name}</option>
      {#each app.store.configs as c, i (i)}
        <option value={String(i)}>{c.name}</option>
      {/each}
    </select>

    <button
      class="ghost"
      id="rename"
      hidden={!!app.naming}
      disabled={app.onEmpty}
      title={app.onEmpty ? "Empty is built in and can't be renamed." : ''}
      onclick={() => app.openNaming('rename')}
    >
      Rename
    </button>
    <button class="ghost" id="saveas" hidden={!!app.naming} onclick={() => app.openNaming('new')}>Save as new</button>
    <span class="wrap" hidden={!app.naming}>
      <input
        type="text"
        id="cfgname"
        maxlength="30"
        placeholder="Name, such as Gaming"
        aria-label="Config name"
        bind:this={nameBox}
        bind:value={app.nameDraft}
        onkeydown={onNameKey}
      />
      <button id="cfgcreate" onclick={() => app.submitName()}>{renaming ? 'Rename' : 'Create'}</button>
      <button class="ghost" id="cfgcancel" onclick={() => app.closeNaming()}>Cancel</button>
    </span>
    <button
      class="ghost"
      id="cfgdel"
      hidden={!!app.naming}
      disabled={app.dirty || app.onEmpty}
      title={app.onEmpty ? "Empty is built in and can't be deleted." : ''}
      onclick={() => app.deleteConfig()}
    >
      Delete
    </button>

    <span class="spacer"></span>
    <strong id="count" data-s={status.s}>{status.text}</strong>
    <button id="discard" disabled={!app.dirty} onclick={() => app.discard()}>Discard</button>
    <button id="save" disabled={!app.dirty} onclick={() => app.save()}>Save</button>
  </div>

  <div class="bar note">
    <p class="sub" id="cfgmsg" role="status">{hint}</p>
    <span class="spacer"></span>
    <button class="ghost" id="copy" hidden={!!app.naming} onclick={copy}>Copy config as JSON</button>
  </div>
  <textarea id="copyout" readonly aria-label="Config JSON" hidden={!copyText} bind:this={copyBox} value={copyText}
  ></textarea>
</div>

<style>
  .cfg {
    position: sticky;
    top: 0;
    z-index: 5;
    padding: var(--4) 0 var(--2);
  }
  .cfg::before,
  .cfg::after {
    content: '';
    position: absolute;
    z-index: -1;
    left: -100vw;
    right: -100vw;
    pointer-events: none;
    background: var(--wash) var(--bg);
    background-attachment: fixed;
  }
  .cfg::before {
    top: 0;
    bottom: 0;
  }
  .cfg::after {
    top: 100%;
    height: var(--4);
    -webkit-mask-image: linear-gradient(#000, transparent);
    mask-image: linear-gradient(#000, transparent);
  }
  @supports not (overflow-x: clip) {
    .cfg::before,
    .cfg::after {
      left: calc(-1 * var(--3));
      right: calc(-1 * var(--3));
    }
  }

  .bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--2);
  }
  .bar .flabel {
    margin-right: var(--1);
  }
  .spacer {
    flex: 1 1 var(--4);
  }
  #cfg {
    min-width: 10rem;
  }
  #cfgname {
    width: 11rem;
  }

  #count {
    display: inline-flex;
    align-items: center;
    gap: var(--2);
    margin-right: var(--2);
    font-weight: 600;
    color: var(--muted);
  }
  #count::before {
    content: '';
    flex: none;
    display: inline-block;
    width: 0.5rem;
    height: 0.5rem;
    border-radius: 50%;
    background: #c3ccd2;
    box-shadow: inset 0 0 0 1px rgb(16 24 29 / 0.12);
  }
  #count[data-s='dirty'] {
    color: var(--orange);
  }
  #count[data-s='dirty']::before {
    background: var(--orange-lit);
    box-shadow: 0 0 0.6rem var(--orange-lit);
  }
  #count[data-s='saved']::before {
    background: var(--cyan-lit);
    box-shadow: 0 0 0.6rem var(--cyan-lit);
  }

  #save:not(:disabled) {
    border-color: transparent;
    background: linear-gradient(180deg, #cb5617, #ab400a);
    color: #fff;
    box-shadow:
      0 1px 2px rgb(120 44 6 / 0.45),
      0 6px 18px -6px rgb(244 122 31 / 0.8);
  }
  #save:hover:not(:disabled) {
    border-color: transparent;
    background: linear-gradient(180deg, #d35c1b, #b5460c);
  }

  .note {
    margin-top: var(--1);
  }
  .note button {
    height: 1.5rem;
    font-size: var(--fs-1);
  }
  #copyout {
    display: block;
    width: 100%;
    height: 8rem;
    margin-top: var(--2);
    padding: var(--3);
    border: 1px solid var(--line-2);
    border-radius: var(--r2);
    background: var(--surface);
    font-family: var(--mono);
    font-size: var(--fs-1);
  }

  @media (max-width: 56rem) {
    .cfg {
      position: static;
    }
    .cfg::before,
    .cfg::after {
      display: none;
    }
  }
</style>