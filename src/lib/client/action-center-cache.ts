import { fetchAdminActionItemsAction, ActionCenterSummary } from "@/app/actions/action-center-actions";

type FetchResult = {
  success: boolean;
  error?: string;
  data?: ActionCenterSummary;
};

let cachedResult: FetchResult | null = null;
let cachedAt = 0;
let inFlightPromise: Promise<FetchResult> | null = null;
const CACHE_TTL_MS = 180_000;

/**
 * Deduplicates simultaneous client fetches from AdminNotificationBell and AdminActionCenterWidget.
 */
export async function getCachedAdminActionItems(forceRefresh = false): Promise<FetchResult> {
  const now = Date.now();
  if (!forceRefresh && cachedResult && now - cachedAt < CACHE_TTL_MS) {
    return cachedResult;
  }

  if (!forceRefresh && inFlightPromise) {
    return inFlightPromise;
  }

  inFlightPromise = fetchAdminActionItemsAction()
    .then((res) => {
      if (res.success) {
        cachedResult = res;
        cachedAt = Date.now();
      }
      return res;
    })
    .finally(() => {
      inFlightPromise = null;
    });

  return inFlightPromise;
}

export function invalidateAdminActionItemsCache(): void {
  cachedResult = null;
  cachedAt = 0;
}
