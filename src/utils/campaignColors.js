export const campaignColors = {
  Red: { bg: '#ffebee', label: '#c62828' },
  Green: { bg: '#e8f5e9', label: '#2e7d32' },
  Blue: { bg: '#e3f2fd', label: '#1565c0' },
  Yellow: { bg: '#fffde7', label: '#f9a825' },
  Purple: { bg: '#f3e5f5', label: '#6a1b9a' },
  Orange: { bg: '#fff3e0', label: '#ef6c00' },
  Default: { bg: '#f5f5f5', label: '#616161' },
};

// Resolve a campaign name that may have a numeric suffix (e.g. "Red-001") back to its base color key.
export function resolveCampaignBase(name) {
  if (!name) return 'Default';
  const base = String(name).split('-')[0];
  return Object.prototype.hasOwnProperty.call(campaignColors, base)
    ? base
    : 'Default';
}
