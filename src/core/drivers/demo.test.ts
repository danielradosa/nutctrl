import { describe, expect, it } from 'vitest';
import { freshLight } from '../lighting';
import { DemoDriver } from './demo';

describe('the demo driver', () => {
  it('reports that no hardware is connected', () => {
    const driver = new DemoDriver([['A']], freshLight(1));
    expect(driver.connected).toBe(false);
    expect(driver.firmware).toBeNull();
  });

  it('remembers what was written, as its own copy', async () => {
    const driver = new DemoDriver([['A']], freshLight(1));
    const map = [['B']];
    await driver.writeKeymap(map);
    map[0][0] = 'C';
    expect(await driver.readKeymap()).toEqual([['B']]);

    await driver.writeLight({ ...freshLight(1), fx: 'wave' });
    expect((await driver.readLight()).fx).toBe('wave');
  });
});