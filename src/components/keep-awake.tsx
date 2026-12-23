import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useEffect } from 'react';

const TAG = 'waiting';

/** Stops the phone from locking itself while this is shown. */
export function KeepAwake() {
  useEffect(() => {
    activateKeepAwakeAsync(TAG).catch(() => {});
    return () => { deactivateKeepAwake(TAG).catch(() => {}); };
  }, []);
  return null;
}
