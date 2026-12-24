import type { Light } from '../lighting';

export interface Driver {
  readonly id: string;
  readonly connected: boolean;
  readonly summary: string;
  readonly connection: string;
  readonly firmware: string | null;

  readKeymap(): Promise<string[][]>;
  writeKeymap(map: string[][]): Promise<void>;
  // null when the board runs an effect the app doesn't have.
  readLight(): Promise<Light | null>;
  writeLight(light: Light): Promise<void>;
}