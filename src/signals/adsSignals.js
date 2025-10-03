import { signal, computed } from '@preact/signals-react';

// Each ad: { adId:number, campaignId:number, name:string, data: Array<MetricSnapshot> }
// MetricSnapshot: { adId:number, impressions:number, clicks:number, users:number, ts:number }
// adsDashboardState shape: { currentCampaignId:number|null, ads: Ad[], loading:boolean, error:string|null, iteration:number, intervalId:any }
const initialState = {
  currentCampaignId: null,
  ads: [],
  loading: true,
  error: null,
  iteration: 0,
  intervalId: null,
};

export const adsDashboardState = signal({ ...initialState });

export const ads = computed(() => adsDashboardState.value.ads);
export const loading = computed(() => adsDashboardState.value.loading);
export const error = computed(() => adsDashboardState.value.error);
export const iteration = computed(() => adsDashboardState.value.iteration);

function generateMetrics(iter, adId) {
  // Simple deterministic-ish generation influenced by iteration
  const base = 1000 + Math.floor(Math.pow(iter + 1, 1.25) * 15);
  const variance = 0.3 + Math.random() * 0.4;
  const impressions = Math.max(10, Math.round(base * variance));
  const ctr = 0.01 + Math.random() * 0.09; // 1% - 10%
  const clicks = Math.round(impressions * ctr);
  const users = Math.round(impressions * (0.4 + Math.random() * 0.4));
  return { adId, impressions, clicks, users, ts: Date.now() };
}
// Add an ad for the currently active campaignId
export function addAd(name, campaignId) {
  const trimmed = (name || '').trim();
  if (!trimmed) return { ok: false, error: 'Ad name required' };
  const state = adsDashboardState.value;
  if (state.currentCampaignId == null) {
    return { ok: false, error: 'No active campaign' };
  }
  if (campaignId != null && campaignId !== state.currentCampaignId) {
    return { ok: false, error: 'Campaign mismatch' };
  }
  if (state.ads.length >= 30)
    return { ok: false, error: 'Maximum 30 ads reached' };
  if (state.ads.some((a) => a.name.toLowerCase() === trimmed.toLowerCase())) {
    return { ok: false, error: 'Ad name already exists' };
  }
  const nextId = state.ads.length
    ? Math.max(...state.ads.map((a) => a.adId)) + 1
    : 0;
  adsDashboardState.value = {
    ...state,
    ads: [
      ...state.ads,
      {
        adId: nextId,
        campaignId: state.currentCampaignId,
        name: trimmed,
        data: [],
      },
    ],
  };
  return { ok: true };
}

export function removeAd(adId) {
  const state = adsDashboardState.value;
  if (state.ads.length <= 1) {
    return { ok: false, error: 'At least one ad is required' };
  }
  adsDashboardState.value = {
    ...state,
    ads: state.ads.filter((a) => a.adId !== adId),
  };
  return { ok: true };
}

export function startAdsPolling({
  campaignId,
  poll = true,
  pollingIntervalMs = 5000,
  minSkeletonMs = 200,
} = {}) {
  stopAdsPolling();
  const prev = adsDashboardState.value;
  const switchingCampaign =
    campaignId != null && campaignId !== prev.currentCampaignId;
  adsDashboardState.value = {
    ...initialState,
    currentCampaignId: campaignId ?? null,
    loading: true,
    // If switching campaign, reset ads; otherwise retain.
    ads: switchingCampaign ? [] : prev.ads,
  };

  // Ensure at least one default ad for this campaign
  if (adsDashboardState.value.ads.length === 0) {
    addAd('Ad 1', campaignId);
  }

  const startTs = Date.now();
  const settleLoading = () => {
    const elapsed = Date.now() - startTs;
    const delay = Math.max(0, minSkeletonMs - elapsed);
    setTimeout(() => {
      adsDashboardState.value = { ...adsDashboardState.value, loading: false };
    }, delay);
  };

  // Initial tick (iteration 0)
  tick();
  settleLoading();

  if (poll) {
    const id = setInterval(() => tick(), pollingIntervalMs);
    adsDashboardState.value = { ...adsDashboardState.value, intervalId: id };
  }
}

function tick() {
  const prev = adsDashboardState.value;
  // Use current iteration as the index for this snapshot (zero-based), then increment.
  const currentIndex = prev.iteration; // starts at 0
  const updatedAds = prev.ads.map((ad) => ({
    ...ad,
    data: [...ad.data, generateMetrics(currentIndex, ad.adId)],
  }));
  adsDashboardState.value = {
    ...prev,
    ads: updatedAds,
    iteration: currentIndex + 1, // increment so next tick uses next index
  };
}

export function stopAdsPolling() {
  const { intervalId } = adsDashboardState.value;
  if (intervalId) clearInterval(intervalId);
  adsDashboardState.value = { ...adsDashboardState.value, intervalId: null };
}

// Test helper / manual reset utility to clear ads dashboard state between tests
export function resetAdsDashboard() {
  stopAdsPolling();
  adsDashboardState.value = { ...initialState };
}
