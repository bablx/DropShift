import { router, useFocusEffect, type Href } from 'expo-router';
import { useCallback } from 'react';

/** Goes back to a screen that is already open below this one, instead of opening a second copy of it. */
export function Leave({ to }: { to: Href }) {
  useFocusEffect(useCallback(() => { router.dismissTo(to); }, [to]));
  return null;
}
