<script lang="ts">
  import { app } from './state.svelte';
</script>

<header class="top">
  <h1>NUTCTRL</h1>
  <div class="topmain">
    <span class="device">
      <i class="led" title={app.driver.connected ? 'Connected' : 'No hardware connected'}></i>
      <b>{app.board.name}</b>
      <span>{app.driver.summary}</span>
    </span>
    <button disabled title="Needs a connected board. Writing to hardware is not built yet.">Write to board</button>
  </div>
</header>

<style>
  .top {
    grid-column: 1/-1;
    display: grid;
    grid-template-columns: calc(var(--side) - var(--3)) minmax(0, 1fr);
    column-gap: var(--6);
    align-items: center;
    height: 3.5rem;
    margin-top: var(--4);
    padding: 0 calc(var(--3) - 1px);
    border: 1px solid rgb(255 255 255 / 0.75);
    border-radius: var(--r3);
    background: linear-gradient(180deg, rgb(255 255 255 / 0.66), rgb(255 255 255 / 0.4));
    -webkit-backdrop-filter: blur(1.25rem) saturate(1.7);
    backdrop-filter: blur(1.25rem) saturate(1.7);
    box-shadow:
      inset 0 1px 0 #fff,
      0 0 0 1px rgb(16 24 29 / 0.05),
      0 1px 2px rgb(16 24 29 / 0.04),
      0 12px 28px -16px rgb(16 24 29 / 0.22);
  }
  h1 {
    font-size: var(--fs-3);
    font-weight: 750;
    letter-spacing: 0.14em;
  }
  .topmain {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--4);
    min-width: 0;
  }
  .device {
    display: inline-flex;
    align-items: center;
    gap: var(--2);
    min-width: 0;
    color: var(--muted);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .device b {
    color: var(--ink);
    font-weight: 600;
  }
  .led {
    flex: none;
    display: inline-block;
    width: 0.5rem;
    height: 0.5rem;
    border-radius: 50%;
    background: #c3ccd2;
    box-shadow: inset 0 0 0 1px rgb(16 24 29 / 0.12);
  }

  @media (max-width: 56rem) {
    .top {
      grid-template-columns: auto minmax(0, 1fr);
      column-gap: var(--4);
      margin-top: var(--3);
    }
    .device span {
      display: none;
    }
  }
</style>