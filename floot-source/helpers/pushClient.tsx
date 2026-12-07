/**
 * Temporary native-safe adapter.
 * Floot-managed push notifications are deliberately disabled in the independent app.
 * A new notification service must be implemented before push is enabled again.
 */
export async function disablePush(): Promise<void> {
  return;
}

export function listenToPush(): () => void {
  return () => undefined;
}
