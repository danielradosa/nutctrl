import type { Light } from '../lighting';

export interface Driver {
  readonly id: string;
  readonly connected: boolean;
  readonly summary: string;
  readonly connection: string;
  readonly firmware: string | null;

  readKeymap(): Promise<string[][]>;
  writeKeymap(map: string[][]): Promise<void>;
  readLight(): Promise<Light>;
  writeLight(light: Light): Promise<void>;
}