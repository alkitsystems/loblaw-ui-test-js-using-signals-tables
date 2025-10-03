import { signal, computed } from '@preact/signals-react';
import { campaigns } from './campaignsSignals';
import { campaignColors, resolveCampaignBase } from '../utils/campaignColors';

// Consolidated UI state for CampaignList table
// sortField: 'id' | 'name' | 'color' | 'bgColor' | 'textColor' | 'startDate' | 'endDate' | 'isActive'
// sortDirection: 'asc' | 'desc'
// filterText: string
// currentPage: number (1-based)
// itemsPerPage: number
export const campaignListUiState = signal({
  sortField: 'id',
  sortDirection: 'asc',
  filterText: '',
  currentPage: 1,
  itemsPerPage: 5,
});

export const updateSort = (field) => {
  const s = campaignListUiState.value;
  if (s.sortField === field) {
    campaignListUiState.value = {
      ...s,
      sortDirection: s.sortDirection === 'asc' ? 'desc' : 'asc',
    };
  } else {
    campaignListUiState.value = {
      ...s,
      sortField: field,
      sortDirection: 'asc',
    };
  }
};

export const setFilterText = (text) => {
  campaignListUiState.value = {
    ...campaignListUiState.value,
    filterText: text,
    currentPage: 1, // reset page on filter change
  };
};

export const setItemsPerPage = (n) => {
  campaignListUiState.value = {
    ...campaignListUiState.value,
    itemsPerPage: n,
    currentPage: 1, // reset page on page size change
  };
};

// Derived: filtered + sorted campaigns
export const filteredCampaigns = computed(() => {
  const { filterText, sortField, sortDirection } = campaignListUiState.value;
  let list = campaigns.value || [];

  if (filterText) {
    const ft = filterText.toLowerCase();
    list = list.filter((c) => {
      const activeStr = c.isActive ? 'active' : 'inactive';
      return (
        c.name.toLowerCase().includes(ft) ||
        c.id.toString().includes(ft) ||
        (c.startDate || '').toLowerCase().includes(ft) ||
        (c.endDate || '').toLowerCase().includes(ft) ||
        activeStr.includes(ft)
      );
    });
  }

  const sorted = [...list].sort((a, b) => {
    let aVal;
    let bVal;
    if (
      sortField === 'color' ||
      sortField === 'bgColor' ||
      sortField === 'textColor'
    ) {
      if (sortField === 'textColor') {
        aVal =
          a.textColor ||
          (
            campaignColors[resolveCampaignBase(a.name)] ||
            campaignColors.Default
          ).label;
        bVal =
          b.textColor ||
          (
            campaignColors[resolveCampaignBase(b.name)] ||
            campaignColors.Default
          ).label;
      } else {
        // bgColor or legacy color
        aVal =
          a.bgColor ||
          a.color ||
          (
            campaignColors[resolveCampaignBase(a.name)] ||
            campaignColors.Default
          ).bg;
        bVal =
          b.bgColor ||
          b.color ||
          (
            campaignColors[resolveCampaignBase(b.name)] ||
            campaignColors.Default
          ).bg;
      }
    } else if (sortField === 'startDate' || sortField === 'endDate') {
      aVal = a[sortField] || '';
      bVal = b[sortField] || '';
    } else if (sortField === 'isActive') {
      aVal = a.isActive ? 1 : 0;
      bVal = b.isActive ? 1 : 0;
    } else {
      aVal = a[sortField];
      bVal = b[sortField];
    }
    if (typeof aVal === 'string') {
      aVal = aVal.toLowerCase();
      bVal = bVal.toLowerCase();
    }
    if (sortDirection === 'asc') return aVal < bVal ? -1 : aVal > bVal ? 1 : 0;
    return aVal > bVal ? -1 : aVal < bVal ? 1 : 0;
  });

  return sorted;
});

export const totalPages = computed(() => {
  const { itemsPerPage } = campaignListUiState.value;
  const total = filteredCampaigns.value.length;
  if (!itemsPerPage) return 1;
  return Math.max(1, Math.ceil(total / itemsPerPage));
});

export const paginatedCampaigns = computed(() => {
  const { currentPage, itemsPerPage } = campaignListUiState.value;
  const startIndex = (currentPage - 1) * itemsPerPage;
  return filteredCampaigns.value.slice(startIndex, startIndex + itemsPerPage);
});

export const paginationMeta = computed(() => {
  const { currentPage, itemsPerPage } = campaignListUiState.value;
  const total = filteredCampaigns.value.length;
  const startIndex = total === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1;
  const endIndex = Math.min(currentPage * itemsPerPage, total);
  return { startIndex, endIndex, total };
});

export const goToPage = (page) => {
  const max = totalPages.value;
  const newPage = Math.min(Math.max(1, page), max);
  if (newPage !== campaignListUiState.value.currentPage) {
    campaignListUiState.value = {
      ...campaignListUiState.value,
      currentPage: newPage,
    };
  }
};

// Test helper: reset UI state
export const resetCampaignListUi = () => {
  campaignListUiState.value = {
    sortField: 'id',
    sortDirection: 'asc',
    filterText: '',
    currentPage: 1,
    itemsPerPage: 5,
  };
};
