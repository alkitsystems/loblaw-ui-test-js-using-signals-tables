import { signal } from '@preact/signals-react';
import { campaignColors, resolveCampaignBase } from '../utils/campaignColors';

// Consolidated state for campaign list local UI (edit dialog + new campaign color pickers + quick jump)
// Fields:
// dialogOpen: boolean
// editingId: number|null
// name: string (editing name)
// bgColor: string (editing background color selection)
// textColor: string (editing text color selection)
// newBgColor: string (new campaign form background color)
// newTextColor: string (new campaign form text color)
// hadCustom: boolean (whether original editing campaign had a custom bg color)
// baseMappedBg: string|null (the base mapped background color)
// quickJumpInput: string (input value for quick page jump)
export const campaignEditState = signal({
  dialogOpen: false,
  editingId: null,
  name: '',
  bgColor: '',
  textColor: '',
  newBgColor: '',
  newTextColor: '',
  startDate: '',
  endDate: '',
  isActive: true,
  hadCustom: false,
  baseMappedBg: null,
  quickJumpInput: '',
});

export function updateCampaignEdit(partial) {
  campaignEditState.value = { ...campaignEditState.value, ...partial };
}

export function resetNewCampaignColors() {
  updateCampaignEdit({ newBgColor: '', newTextColor: '' });
}

export function startEditing(campaign) {
  // Resolve base color so suffixed names like Red-000 map correctly
  const base = resolveCampaignBase(campaign.name);
  const mapping = campaignColors[base] || campaignColors.Default;
  const mappedBg = mapping.bg;
  const mappedText = mapping.label;
  updateCampaignEdit({
    dialogOpen: true,
    editingId: campaign.id,
    name: campaign.name,
    bgColor: campaign.bgColor || campaign.color || mappedBg,
    textColor: campaign.textColor || mappedText,
    startDate: campaign.startDate || new Date().toISOString().slice(0, 10),
    endDate:
      campaign.endDate ||
      campaign.startDate ||
      new Date().toISOString().slice(0, 10),
    isActive: typeof campaign.isActive === 'boolean' ? campaign.isActive : true,
    hadCustom: !!campaign.bgColor || !!campaign.color,
    baseMappedBg: mappedBg,
  });
}

export function closeEditing() {
  updateCampaignEdit({
    dialogOpen: false,
    editingId: null,
    name: '',
    bgColor: '',
    textColor: '',
    startDate: '',
    endDate: '',
    isActive: true,
    hadCustom: false,
    baseMappedBg: null,
  });
}

export function setQuickJumpInput(val) {
  updateCampaignEdit({ quickJumpInput: val });
}
