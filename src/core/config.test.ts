import { describe, expect, it } from 'vitest';
import { layoutBoard, defaultMaps } from './board';
import { NUT75 } from './boards/weikav-nut75';
import { copyConfig, exportJson, nameProblem, nextName, same, validConfig, type Config } from './config';
import { freshLight } from './lighting';

const { keys } = layoutBoard(NUT75);
const config = (name: string): Config => ({ name, map: defaultMaps(NUT75, keys), light: freshLight(keys.length) });

describe('comparing configs', () => {
  it('sees a copy as the same', () => {
    const a = config('A');
    const b = copyConfig(a);
    expect(same(a.map, a.light, b.map, b.light)).toBe(true);
  });

  it('notices a remapped key, a changed setting and a coloured key', () => {
    const a = config('A');
    for (const change of [
      (c: Config) => (c.map[1][0] = 'MUTE'),
      (c: Config) => (c.light.bri = 50),
      (c: Config) => (c.light.keys[7] = '#ff2a2a'),
    ]) {
      const b = copyConfig(a);
      change(b);
      expect(same(a.map, a.light, b.map, b.light)).toBe(false);
    }
  });

  it('does not share anything with its copy', () => {
    const a = config('A');
    copyConfig(a).map[0][0] = 'MUTE';
    expect(a.map[0][0]).toBe('ESC');
  });
});

describe('validConfig', () => {
  it('accepts a config for this board', () => {
    expect(validConfig(config('A'), 82, 2)).toBe(true);
  });

  it('rejects the wrong shape', () => {
    expect(validConfig(null, 82, 2)).toBe(false);
    expect(validConfig({ ...config('A'), name: 5 }, 82, 2)).toBe(false);
    expect(validConfig(config('A'), 61, 2)).toBe(false);
    expect(validConfig(config('A'), 82, 3)).toBe(false);
    expect(validConfig({ ...config('A'), light: { ...freshLight(82), color: 'red' } }, 82, 2)).toBe(false);
  });
});

describe('config names', () => {
  const configs = [config('Work'), config('Gaming')];

  it('keeps Empty for the built-in config', () => {
    expect(nameProblem('empty', configs, -1)).toMatch(/built-in/);
  });

  it('must be unique, ignoring case', () => {
    expect(nameProblem('WORK', configs, -1)).toMatch(/already has that name/);
    expect(nameProblem('Travel', configs, -1)).toBe('');
  });

  it('lets a config keep its own name when renamed', () => {
    expect(nameProblem('work', configs, 0)).toBe('');
    expect(nameProblem('work', configs, 1)).not.toBe('');
  });

  it('finds a free name for an unnamed config', () => {
    expect(nextName(configs)).toBe('Config 3');
    expect(nextName([...configs, config('Config 3')])).toBe('Config 4');
    expect(nextName([config('Config 2')])).toBe('Config 3');
  });
});

describe('exportJson', () => {
  it('writes the format version, the board and one entry per layer', () => {
    const c = config('Work');
    const out = JSON.parse(exportJson(NUT75, c.name, c.map, c.light));
    expect(out).toMatchObject({ app: 'nutctrl', version: 0, board: 'weikav-nut75', name: 'Work' });
    expect(out.layers.map((l: { name: string }) => l.name)).toEqual(['Base', 'Fn']);
    expect(out.layers[0].keys).toHaveLength(82);
    expect(out.lighting.fx).toBe('off');
  });
});