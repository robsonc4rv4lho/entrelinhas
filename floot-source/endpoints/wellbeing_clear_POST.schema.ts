import { clearLocalEntries, markClearPending } from "../../src/offlineStore";
import { getActiveStorageScope, isAccountMode } from "../../src/apiBridge";
import { syncPendingEntries } from "../../src/offlineSync";
export type OutputType = { success: true };
export const postWellbeingClear = async (_init?: RequestInit): Promise<OutputType> => {
  const scope = getActiveStorageScope();
  if (isAccountMode()) {
    await markClearPending(scope);
    await syncPendingEntries();
  } else {
    await clearLocalEntries(scope);
  }
  return { success: true };
};
