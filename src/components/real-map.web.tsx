// The phone map does not run in a browser, so the browser preview keeps the drawn map.
import type { RealMapProps } from './real-map';

export const HAS_MAP = false;
export function RealMap(_: RealMapProps) {
  return null;
}
