<script lang="ts">
  import Keyboard from './Keyboard.svelte';
  import Sections from './Sections.svelte';
  import Toolbar from './Toolbar.svelte';
  import TopBar from './TopBar.svelte';
  import { app, type View } from './state.svelte';
  import Device from './views/Device.svelte';
  import Keymap from './views/Keymap.svelte';
  import Lighting from './views/Lighting.svelte';

  const titles: Record<View, string> = { keymap: 'Keymap', lighting: 'Lighting', device: 'Device' };
</script>

<svelte:window onhashchange={() => app.readHash()} />

<div class="app">
  <TopBar />
  <Sections />

  <main>
    <Toolbar />

    <div class="head">
      <h2>{titles[app.view]}</h2>
      {#if app.view === 'keymap'}
        <div class="wrap">
          <span class="flabel">Layer</span>
          <span class="opts" role="radiogroup" aria-label="Layer">
            {#each app.board.layers as name, i (i)}
              <label>
                <input type="radio" name="layer" value={i} checked={i === app.layer} onchange={() => app.setLayer(i)} />
                {i}
                {name}
              </label>
            {/each}
          </span>
        </div>
      {/if}
    </div>

    <Keyboard />

    <Keymap />
    <Lighting />
    <Device />
  </main>
</div>

<style>
  .app {
    display: grid;
    grid-template-columns: var(--side) minmax(0, 1fr);
    column-gap: var(--6);
    max-width: var(--page);
    margin: 0 auto;
    padding: 0 var(--5) var(--6);
  }
  main {
    grid-column: 2;
    min-width: 0;
  }

  .head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--2) var(--4);
    min-height: var(--ctl);
    margin: var(--5) 0 var(--4);
  }
  h2 {
    font-size: var(--fs-4);
    font-weight: 680;
    letter-spacing: -0.01em;
  }

  @media (max-width: 56rem) {
    .app {
      grid-template-columns: minmax(0, 1fr);
      padding: 0 var(--4) var(--5);
    }
    main {
      grid-column: 1;
    }
  }
</style>