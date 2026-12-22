// The phone map does not run in a browser, so the browser preview keeps the drawn map.
import type { ReactNode } from 'react';

import type { Place, Region } from '@/lib/geo';

export const HAS_MAP = false;
export type Pin = { id: string; at: Place; art: ReactNode };
export function RealMap(_: { region: Region; pins?: Pin[]; line?: [Place, Place]; dark?: boolean; label: string; bottom?: number }) {
  return null;
}
