import { signal, computed } from '@preact/signals-react';
import { campaignColors, resolveCampaignBase } from '../utils/campaignColors';

// Unified campaigns state
// Shape: { data: array, loading: boolean, error: string | null }
export const campaignsState = signal({ data: [], loading: false, error: null });

// Derived selectors
export const campaigns = computed(() => campaignsState.value.data);
export const loading = computed(() => campaignsState.value.loading);
export const error = computed(() => campaignsState.value.error);

const STORAGE_KEY = 'campaigns-data-v1'; // keeping same key; objects get new fields lazily

function loadFromStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed;
  } catch {
    // ignore corrupt storage
  }
  return null;
}

function saveToStorage(list) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {
    // storage full or unavailable, ignore silently
  }
}

// Normalize legacy campaigns: ensure bgColor/textColor fields exist, migrate legacy 'color'
function normalizeCampaign(c) {
  const base = resolveCampaignBase(c.name);
  const mapping = campaignColors[base] || campaignColors.Default;
  const legacyBg = c.bgColor || c.color || null;
  const today = new Date().toISOString().slice(0, 10);
  return {
    ...c,
    bgColor: legacyBg || null,
    textColor: c.textColor || mapping.label || null,
    // New fields with safe defaults
    startDate: c.startDate || today,
    endDate: c.endDate || c.startDate || today,
    isActive: typeof c.isActive === 'boolean' ? c.isActive : true,
    // keep legacy color field in sync for backward compatibility (UI may still read .color)
    color: legacyBg || null,
  };
}

// Bulk generation of 300 campaigns per base color with suffixed names (e.g. Red-000 .. Red-299)
export function generateBulkCampaigns() {
  const bases = Object.keys(campaignColors).filter((k) => k !== 'Default');
  let id = 0;
  const list = [];
  for (const base of bases) {
    for (let i = 0; i < 300; i++) {
      const suffix = String(i).padStart(3, '0');
      list.push({ id: id++, name: `${base}-${suffix}` });
    }
  }
  return list.map(normalizeCampaign);
}

// Initialize from storage eagerly (synchronous) if available
const stored = typeof window !== 'undefined' ? loadFromStorage() : null;
if (stored && stored.length) {
  let migrated = stored;

  const needsExpansion =
    Array.isArray(migrated) &&
    migrated.length <= 10 &&
    migrated.every(
      (c) => typeof c.name === 'string' && !/-\d{3}$/.test(c.name)
    );
  if (needsExpansion) {
    migrated = generateBulkCampaigns();
    saveToStorage(migrated);
  }
  campaignsState.value = {
    data: migrated.map(normalizeCampaign),
    loading: false,
    error: null,
  };
}

export const fetchCampaigns = async () => {
  try {
    campaignsState.value = {
      ...campaignsState.value,
      loading: true,
      error: null,
    };

    // Optional small dev delay to simulate network
    if (import.meta.env.DEV) {
      await new Promise((resolve) => setTimeout(resolve, 200));
    }
    // If we already have data (maybe from storage), skip network unless empty
    let data = campaignsState.value.data;
    if (!data.length) {
      const res = await fetch('/api/campaigns');
      if (!res.ok) throw new Error('Failed to fetch campaigns');
      data = await res.json();
      // If the API returns only a small seed set, expand to bulk list per requirement
      if (Array.isArray(data) && data.length <= 10) {
        data = generateBulkCampaigns();
      }
    } else {
      // If existing in-memory data is still the old small unsuffixed seed, expand it (late migration)
      const needsExpansion =
        Array.isArray(data) &&
        data.length <= 10 &&
        data.every(
          (c) => typeof c.name === 'string' && !/-\d{3}$/.test(c.name)
        );
      if (needsExpansion) {
        data = generateBulkCampaigns();
      }
    }
    // Normalize
    data = data.map(normalizeCampaign);
    campaignsState.value = { data, loading: true, error: null };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Unknown error occurred';
    campaignsState.value = { data: [], loading: true, error: message };
  } finally {
    campaignsState.value = { ...campaignsState.value, loading: false };
    // Persist after load
    saveToStorage(campaignsState.value.data);
  }
};

// CRUD operations
export const addCampaign = (
  name,
  bgColor,
  textColor,
  startDate,
  endDate,
  isActive
) => {
  const trimmed = name.trim();
  if (!trimmed) return { ok: false, error: 'Name required' };
  const current = campaignsState.value.data;
  const exists = current.some(
    (c) => c.name.toLowerCase() === trimmed.toLowerCase()
  );
  if (exists) return { ok: false, error: 'Campaign name already exists' };
  // Ensure date ordering (ISO format allows lexical compare)
  let normalizedEndDate = endDate;
  if (startDate && normalizedEndDate && startDate > normalizedEndDate) {
    normalizedEndDate = startDate; // coerce forward to maintain invariant
  }
  const nextId = current.length ? Math.max(...current.map((c) => c.id)) + 1 : 0;
  const mapping = campaignColors[trimmed] || campaignColors.Default;
  const today = new Date().toISOString().slice(0, 10);
  const updated = [
    ...current,
    {
      id: nextId,
      name: trimmed,
      bgColor: bgColor || null,
      textColor: textColor || mapping.label || null,
      startDate: startDate || today,
      endDate: normalizedEndDate || startDate || today,
      isActive: typeof isActive === 'boolean' ? isActive : true,
      // legacy field for compatibility
      color: bgColor || null,
    },
  ];
  campaignsState.value = { ...campaignsState.value, data: updated };
  saveToStorage(updated);
  return { ok: true };
};

export const updateCampaign = (
  id,
  name,
  bgColor,
  textColor,
  startDate,
  endDate,
  isActive
) => {
  const trimmed = name.trim();
  if (!trimmed) return { ok: false, error: 'Name required' };
  const current = campaignsState.value.data;
  const index = current.findIndex((c) => c.id === id);
  if (index === -1) return { ok: false, error: 'Campaign not found' };
  const nameClash = current.some(
    (c) => c.id !== id && c.name.toLowerCase() === trimmed.toLowerCase()
  );
  if (nameClash) return { ok: false, error: 'Campaign name already exists' };
  // Normalize date ordering if both provided
  let normalizedEndDate = endDate;
  if (startDate && normalizedEndDate && startDate > normalizedEndDate) {
    normalizedEndDate = startDate;
  }
  const updated = [...current];
  const mapping = campaignColors[trimmed] || campaignColors.Default;
  updated[index] = {
    ...updated[index],
    name: trimmed,
    bgColor: bgColor ?? updated[index].bgColor ?? null,
    textColor: textColor ?? updated[index].textColor ?? (mapping.label || null),
    startDate: startDate || updated[index].startDate,
    endDate:
      normalizedEndDate ||
      updated[index].endDate ||
      startDate ||
      updated[index].startDate,
    isActive:
      typeof isActive === 'boolean'
        ? isActive
        : updated[index].isActive ?? true,
    color: bgColor ?? updated[index].bgColor ?? null, // keep legacy sync
  };
  campaignsState.value = { ...campaignsState.value, data: updated };
  saveToStorage(updated);
  return { ok: true };
};

export const deleteCampaign = (id) => {
  const current = campaignsState.value.data;
  const updated = current.filter((c) => c.id !== id);
  if (updated.length === current.length)
    return { ok: false, error: 'Not found' };
  campaignsState.value = { ...campaignsState.value, data: updated };
  saveToStorage(updated);
  return { ok: true };
};

export const resetCampaigns = () => {
  localStorage.removeItem(STORAGE_KEY);
  campaignsState.value = { data: [], loading: false, error: null };
};
