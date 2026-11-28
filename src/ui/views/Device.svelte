<script lang="ts">
  import { probe } from '../../core/drivers/webhid';
  import { app } from '../state.svelte';

  let found = $state('');

  async function look() {
    found = await probe();
  }
</script>

<section class="stack" hidden={app.view !== 'device'}>
  <div class="grid2">
    <div class="panel">
      <h3>Board</h3>
      <dl class="kv">
        <dt>Model</dt>
        <dd>{app.board.name}</dd>
        <dt>Connection</dt>
        <dd>{app.driver.connection}</dd>
        <dt>Modes</dt>
        <dd>USB-C, 2.4 GHz, Bluetooth</dd>
        <dt>Config over</dt>
        <dd>USB and 2.4 GHz only</dd>
        <dt>Firmware</dt>
        <dd>{app.driver.firmware ?? 'Unknown'}</dd>
      </dl>
    </div>
    <div class="panel">
      <h3>What this prototype does</h3>
      <ul class="status">
        <li><i class="tag ok">works</i>Remap keys on two layers</li>
        <li><i class="tag ok">works</i>Lighting effects and per-key colours</li>
        <li><i class="tag ok">works</i>Named configs you can rename, kept in this browser</li>
        <li><i class="tag ok">works</i>Key tester from your current keyboard</li>
        <li><i class="tag next">next</i>Read VID, PID and HID reports from the NUT75</li>
        <li><i class="tag next">next</i>Read and write the real keymap and lights</li>
        <li><i class="tag">later</i>Macros, wheel mapping, light bars</li>
      </ul>
      <p class="sub">The Fn layer defaults here are examples, not the NUT75 factory layer.</p>
    </div>
  </div>

  <div class="panel">
    <div class="phead flush">
      <div>
        <h3>Find a board</h3>
        <p class="sub">
          Lists a USB keyboard's vendor ID, product ID and HID interfaces. This is the first step to speaking its
          protocol.
        </p>
      </div>
      <button onclick={look}>Look for a USB board</button>
    </div>
    <pre hidden={!found}>{found}</pre>
  </div>
</section>

<style>
  .grid2 {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(18rem, 1fr));
    gap: var(--4);
  }
  .kv {
    display: grid;
    grid-template-columns: max-content 1fr;
    gap: var(--2) var(--5);
    margin-top: var(--4);
  }
  .kv dt {
    color: var(--muted);
  }
  .status {
    display: flex;
    flex-direction: column;
    gap: var(--2);
    margin: var(--4) 0;
  }
  .status li {
    display: flex;
    align-items: baseline;
    gap: var(--3);
  }
  .tag {
    flex: none;
    min-width: 3.25rem;
    padding: 1px var(--2);
    border-radius: 99px;
    background: rgb(16 24 29 / 0.06);
    color: var(--muted);
    font-style: normal;
    font-size: var(--fs-1);
    font-weight: 600;
    text-align: center;
  }
  .tag.ok {
    background: var(--cyan-tint);
    color: var(--cyan);
  }
  .tag.next {
    background: var(--orange-tint);
    color: var(--orange);
  }
  pre {
    margin: var(--4) 0 0;
    padding: var(--3);
    border: 1px solid var(--line);
    border-radius: var(--r2);
    background: var(--sunken);
    overflow-x: auto;
    white-space: pre-wrap;
    word-break: break-word;
    font-family: var(--mono);
    font-size: var(--fs-1);
  }
</style>