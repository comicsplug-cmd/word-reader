import { useEffect } from 'react';
import { BackHandler } from 'react-native';

/**
 * Claims the Android hardware back button while `enabled` is true.
 *
 * Return `true` from the handler when the press was consumed (a sheet closed, a
 * mode exited); return `false` to let the navigator pop the screen as usual.
 * The handler must be memoised — it is the effect's dependency.
 */
export function useBackGuard(handler: () => boolean, enabled = true) {
  useEffect(() => {
    if (!enabled) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', handler);
    return () => subscription.remove();
  }, [handler, enabled]);
}
