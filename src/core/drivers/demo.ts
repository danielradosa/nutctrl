import { copyMap } from '../config';
import { copyLight, type Light } from '../lighting';
import type { Driver } from './driver';

export class DemoDriver implements Driver {
  readonly id = 'demo';
  readonly connected = false;
  readonly summary = 'Demo board, no hardware connected';
  readonly connection = 'Demo, no hardware';
  readonly firmware = null;

  #map: string[][];
  #light: Light;

  constructor(map: string[][], light: Light) {
    this.#map = copyMap(map);
    this.#light = copyLight(light);
  }

  async readKeymap(): Promise<string[][]> {
    return copyMap(this.#map);
  }

  async writeKeymap(map: string[][]): Promise<void> {
    this.#map = copyMap(map);
  }

  async readLight(): Promise<Light> {
    return copyLight(this.#light);
  }

  async writeLight(light: Light): Promise<void> {
    this.#light = copyLight(light);
  }
}