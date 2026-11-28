<script lang="ts">
  import { app, type View } from './state.svelte';
</script>

{#snippet link(view: View, name: string)}
  <a href="#{view}" aria-current={app.view === view ? 'true' : 'false'} onclick={() => app.show(view)}>{name}</a>
{/snippet}

<nav aria-label="Sections">
  {@render link('keymap', 'Keymap')}
  {@render link('lighting', 'Lighting')}
  <span title="Not built yet">Macros<i>later</i></span>
  {@render link('device', 'Device')}
</nav>

<style>
  nav {
    grid-column: 1;
    align-self: start;
    position: sticky;
    top: 0;
    z-index: 6;
    display: flex;
    flex-direction: column;
    gap: var(--1);
    padding-top: var(--4);
  }
  a,
  span {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: space-between;
    height: 2.25rem;
    padding: 0 var(--3);
    border-radius: var(--r2);
    color: var(--muted);
    font-size: var(--fs-3);
    font-weight: 500;
    text-decoration: none;
    transition:
      background-color 0.12s,
      color 0.12s;
  }
  a:hover {
    background: rgb(16 24 29 / 0.05);
    color: var(--ink);
  }
  a[aria-current='true'] {
    background: var(--surface);
    color: var(--ink);
    font-weight: 650;
    box-shadow:
      var(--shadow-1),
      0 0 0 1px var(--line);
  }
  a[aria-current='true']::before {
    content: '';
    position: absolute;
    left: 0;
    top: 0.625rem;
    bottom: 0.625rem;
    width: 3px;
    border-radius: 0 3px 3px 0;
    background: var(--cyan);
    box-shadow: 0 0 0.5rem var(--cyan-lit);
  }
  span {
    color: var(--faint);
    cursor: not-allowed;
  }
  span i {
    font-style: normal;
    font-size: var(--fs-1);
    padding: 0 var(--2);
    border-radius: 99px;
    background: rgb(16 24 29 / 0.06);
    color: var(--muted);
  }

  @media (max-width: 56rem) {
    nav {
      position: static;
      flex-direction: row;
      flex-wrap: wrap;
      padding-top: var(--3);
    }
    a[aria-current='true']::before {
      left: 0.625rem;
      right: 0.625rem;
      top: auto;
      bottom: 0;
      width: auto;
      height: 3px;
      border-radius: 3px 3px 0 0;
    }
  }
</style>