import { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { useSignals } from '@preact/signals-react/runtime';
import { useNavigate } from 'react-router-dom';
import { campaignColors, resolveCampaignBase } from '../utils/campaignColors';
import CampaignUpsertDialog from './CampaignUpsertDialog';
import CampaignDeleteDialog from './CampaignDeleteDialog';

import {
  loading,
  error,
  fetchCampaigns,
  deleteCampaign,
} from '../signals/campaignsSignals';
import {
  campaignListUiState,
  updateSort,
  setFilterText,
  setItemsPerPage,
  goToPage,
  paginatedCampaigns,
  totalPages,
  paginationMeta,
} from '../signals/campaignListUiSignals';
import {
  campaignEditState,
  updateCampaignEdit,
  startEditing,
  closeEditing,
  setQuickJumpInput,
} from '../signals/campaignListEditSignals';

const CampaignList = () => {
  useSignals();
  const navigate = useNavigate();
  const [isSmallScreen, setIsSmallScreen] = useState(
    typeof window !== 'undefined' ? window.innerWidth < 480 : false
  );
  const [deleteDialog, setDeleteDialog] = useState({
    open: false,
    id: null,
    name: '',
  });

  // Track viewport width to switch between table and card layouts
  useEffect(() => {
    const handler = () => {
      setIsSmallScreen(window.innerWidth < 480);
    };
    window.addEventListener('resize', handler);
    return () => window.removeEventListener('resize', handler);
  }, []);

  // Fetch campaigns once
  useEffect(() => {
    fetchCampaigns();
  }, []);

  // Listen for quick jump events dispatched by QuickJump component
  useEffect(() => {
    const handler = (e) => {
      if (e.detail && typeof e.detail.page === 'number') {
        goToPage(e.detail.page);
      }
    };
    window.addEventListener('campaignJumpPage', handler);
    return () => window.removeEventListener('campaignJumpPage', handler);
  }, []);

  // Edit dialog stable state (must be declared before any early returns for hook order)
  const editingCampaignId = useRef(null);
  const lastFocusedBeforeDialog = useRef(null);
  const dialogRef = useRef(null);

  const { sortField, sortDirection, filterText, currentPage, itemsPerPage } =
    campaignListUiState.value;

  const getSortIcon = (field) => {
    if (sortField !== field) return '↕️';
    return sortDirection === 'asc' ? '↑' : '↓';
  };

  const { startIndex, endIndex, total } = paginationMeta.value;

  const openEditDialog = (campaign) => {
    editingCampaignId.current = campaign.id;
    lastFocusedBeforeDialog.current = document.activeElement;
    startEditing(campaign);
  };

  const closeEditDialog = () => {
    closeEditing();
    editingCampaignId.current = null;
    // restore focus to triggering element
    if (
      lastFocusedBeforeDialog.current &&
      lastFocusedBeforeDialog.current.focus
    ) {
      lastFocusedBeforeDialog.current.focus();
    }
  };

  // Focus trap & ESC handling when dialog open
  useEffect(() => {
    if (!campaignEditState.value.dialogOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        closeEditDialog();
        return;
      }
      if (e.key === 'Tab') {
        const root = dialogRef.current;
        if (!root) return;
        const focusables = root.querySelectorAll(
          'a[href], button:not([disabled]), textarea, input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', handleKeyDown, true);
    return () => document.removeEventListener('keydown', handleKeyDown, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- dialogOpen is a signal; value ensures re-render, dependency acceptable
  }, [campaignEditState.value.dialogOpen]);

  const requestDelete = (id, name) => {
    setDeleteDialog({ open: true, id, name });
  };
  const closeDeleteDialog = () =>
    setDeleteDialog({ open: false, id: null, name: '' });
  const confirmDelete = () => {
    if (deleteDialog.id == null) return;
    const res = deleteCampaign(deleteDialog.id);
    if (!res.ok) alert(res.error);
    closeDeleteDialog();
  };

  return (
    <section aria-labelledby='campaigns-heading' className='container'>
      <h2 id='campaigns-heading'>Campaigns</h2>

      {/* Loading / Error states handled inline to preserve hook order */}
      {loading.value && <p>Loading...</p>}
      {error.value && !loading.value && (
        <div className='error'>{error.value}</div>
      )}

      {!loading.value && !error.value && (
        <>
          {/* Add Campaign Button -> opens dialog in add mode */}
          <div style={{ marginBottom: '1rem' }}>
            <button
              type='button'
              className='action-button'
              aria-label='Add campaign'
              onClick={() => {
                updateCampaignEdit({
                  dialogOpen: true,
                  editingId: null,
                  name: '',
                  bgColor: campaignEditState.value.newBgColor || '',
                  textColor: campaignEditState.value.newTextColor || '',
                  startDate: new Date().toISOString().slice(0, 10),
                  endDate: new Date().toISOString().slice(0, 10),
                  isActive: true,
                  hadCustom: false,
                  baseMappedBg: null,
                });
              }}
            >
              Add Campaign
            </button>
          </div>

          {/* Filter and items per page controls */}
          <div className='table-controls'>
            <div className='filter-container'>
              <label htmlFor='campaign-filter'>Filter campaigns:</label>
              <input
                id='campaign-filter'
                type='text'
                placeholder='Search by name or ID...'
                value={filterText}
                onChange={(e) => setFilterText(e.target.value)}
                className='filter-input'
              />
            </div>
            <div className='items-per-page'>
              <label htmlFor='items-per-page'>Items per page:</label>
              <select
                id='items-per-page'
                value={itemsPerPage}
                onChange={(e) => setItemsPerPage(Number(e.target.value))}
                className='items-select'
              >
                <option value={5}>5</option>
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
                <option value={200}>200</option>
              </select>
            </div>
          </div>

          {!isSmallScreen && (
            <div className='campaign-table-container'>
              <table className='campaign-table'>
                <thead>
                  <tr>
                    <th
                      onClick={() => updateSort('id')}
                      className='sortable-header col-id'
                      aria-label='Sort by ID'
                    >
                      ID {getSortIcon('id')}
                    </th>
                    <th
                      onClick={() => updateSort('name')}
                      className='sortable-header sticky col-name'
                      aria-label='Sort by Name'
                    >
                      Name {getSortIcon('name')}
                    </th>
                    <th
                      onClick={() => updateSort('bgColor')}
                      className='sortable-header col-bg'
                      aria-label='Sort by Background Color'
                    >
                      Background Color {getSortIcon('bgColor')}
                    </th>
                    <th
                      onClick={() => updateSort('textColor')}
                      className='sortable-header col-text'
                      aria-label='Sort by Text Color'
                    >
                      Text Color {getSortIcon('textColor')}
                    </th>
                    <th
                      onClick={() => updateSort('startDate')}
                      className='sortable-header col-start'
                      aria-label='Sort by Start Date'
                    >
                      Start Date {getSortIcon('startDate')}
                    </th>
                    <th
                      onClick={() => updateSort('endDate')}
                      className='sortable-header col-end'
                      aria-label='Sort by End Date'
                    >
                      End Date {getSortIcon('endDate')}
                    </th>
                    <th
                      onClick={() => updateSort('isActive')}
                      className='sortable-header col-active'
                      aria-label='Sort by Active State'
                    >
                      Active {getSortIcon('isActive')}
                    </th>
                    <th className='actions-col col-actions'>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedCampaigns.value.map((campaign) => {
                    const base = resolveCampaignBase(campaign.name);
                    const mapping =
                      campaignColors[base] || campaignColors.Default;
                    const bg = campaign.bgColor || campaign.color || mapping.bg;
                    const txt = campaign.textColor || mapping.label;
                    return (
                      <tr key={campaign.id} className='campaign-row'>
                        <td className='col-id'>{campaign.id}</td>
                        <td className='sticky name-cell col-name'>
                          {campaign.name}
                        </td>
                        <td className='col-bg'>
                          <div
                            className='color-indicator'
                            style={{
                              backgroundColor: bg,
                              width: '20px',
                              height: '20px',
                              borderRadius: '4px',
                              display: 'inline-block',
                              border: '1px solid #ccc',
                            }}
                            role='img'
                            aria-hidden='true'
                          />
                          <span className='sr-only'>
                            {campaign.name} background color
                          </span>
                        </td>
                        <td className='col-text'>
                          <div
                            className='color-indicator'
                            style={{
                              backgroundColor: txt,
                              width: '20px',
                              height: '20px',
                              borderRadius: '4px',
                              display: 'inline-block',
                              border: '1px solid #ccc',
                            }}
                            role='img'
                            aria-hidden='true'
                          />
                          <span className='sr-only'>
                            {campaign.name} text color
                          </span>
                        </td>
                        <td className='col-start'>{campaign.startDate}</td>
                        <td className='col-end'>{campaign.endDate}</td>
                        <td className='col-active'>
                          {campaign.isActive ? 'Yes' : 'No'}
                        </td>
                        <td className='actions-col col-actions'>
                          <button
                            className='action-button'
                            onClick={() =>
                              navigate(`/ads/${campaign.id}/${campaign.name}`)
                            }
                            aria-label={`View ads for ${campaign.name}`}
                          >
                            View
                          </button>{' '}
                          <button
                            type='button'
                            className='action-button secondary'
                            onClick={() => openEditDialog(campaign)}
                            aria-label={`Edit campaign ${campaign.name}`}
                          >
                            Edit
                          </button>{' '}
                          <button
                            type='button'
                            className='action-button danger'
                            onClick={() =>
                              requestDelete(campaign.id, campaign.name)
                            }
                            aria-label={`Delete campaign ${campaign.name}`}
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {isSmallScreen && (
            <div
              className='campaign-cards'
              role='list'
              aria-label='Campaign cards'
            >
              {paginatedCampaigns.value.map((campaign) => {
                const base = resolveCampaignBase(campaign.name);
                const mapping = campaignColors[base] || campaignColors.Default;
                const bg = campaign.bgColor || campaign.color || mapping.bg;
                const txt = campaign.textColor || mapping.label;
                return (
                  <article
                    key={campaign.id}
                    className='campaign-card'
                    role='listitem'
                    aria-label={`Campaign ${campaign.name}`}
                  >
                    <header className='campaign-card-header'>
                      <div className='campaign-card-name'>{campaign.name}</div>
                      <div className='campaign-card-meta'>#{campaign.id}</div>
                    </header>
                    <div className='campaign-card-body'>
                      <div className='campaign-card-row'>
                        <span className='label'>Start:</span>
                        <span>{campaign.startDate}</span>
                      </div>
                      <div className='campaign-card-row'>
                        <span className='label'>End:</span>
                        <span>{campaign.endDate}</span>
                      </div>
                      <div className='campaign-card-row'>
                        <span className='label'>Active:</span>
                        <span>{campaign.isActive ? 'Yes' : 'No'}</span>
                      </div>
                      <details className='campaign-card-details'>
                        <summary className='details-summary'>More</summary>
                        <div className='campaign-card-row'>
                          <span className='label'>BG:</span>
                          <span>
                            <span
                              className='color-indicator-inline'
                              style={{ backgroundColor: bg }}
                              aria-label='Background color'
                            />
                          </span>
                        </div>
                        <div className='campaign-card-row'>
                          <span className='label'>Text:</span>
                          <span>
                            <span
                              className='color-indicator-inline'
                              style={{ backgroundColor: txt }}
                              aria-label='Text color'
                            />
                          </span>
                        </div>
                      </details>
                    </div>
                    <div className='campaign-card-actions'>
                      <button
                        className='action-button'
                        onClick={() =>
                          navigate(`/ads/${campaign.id}/${campaign.name}`)
                        }
                        aria-label={`View ads for ${campaign.name}`}
                      >
                        View
                      </button>
                      <button
                        type='button'
                        className='action-button secondary'
                        onClick={() => openEditDialog(campaign)}
                        aria-label={`Edit campaign ${campaign.name}`}
                      >
                        Edit
                      </button>
                      <button
                        type='button'
                        className='action-button danger'
                        onClick={() =>
                          requestDelete(campaign.id, campaign.name)
                        }
                        aria-label={`Delete campaign ${campaign.name}`}
                      >
                        Delete
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* Pagination */}
          {totalPages.value > 1 && (
            <nav
              className='pagination'
              aria-label='Campaign pagination'
              style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}
            >
              {(() => {
                const tp = totalPages.value;
                const cp = currentPage;
                const range = buildPaginationRange(cp, tp);
                return (
                  <>
                    <button
                      className='pagination-button'
                      onClick={() => goToPage(1)}
                      disabled={cp === 1}
                      aria-label='First page'
                    >
                      « First
                    </button>
                    <button
                      className='pagination-button'
                      onClick={() => goToPage(cp - 1)}
                      disabled={cp === 1}
                      aria-label='Previous page'
                    >
                      ‹ Prev
                    </button>
                    <div
                      className='page-numbers'
                      style={{
                        display: 'flex',
                        gap: '0.25rem',
                        flexWrap: 'wrap',
                      }}
                    >
                      {range.map((item, idx) =>
                        item === '…' ? (
                          <span
                            key={`ellipsis-${idx}`}
                            aria-hidden='true'
                            style={{ padding: '0.5rem 0.6rem' }}
                          >
                            …
                          </span>
                        ) : (
                          <button
                            key={item}
                            className={`page-number ${
                              cp === item ? 'active' : ''
                            }`}
                            onClick={() => goToPage(item)}
                            aria-label={`Go to page ${item}`}
                            aria-current={cp === item ? 'page' : undefined}
                          >
                            {item}
                          </button>
                        )
                      )}
                    </div>
                    <button
                      className='pagination-button'
                      onClick={() => goToPage(cp + 1)}
                      disabled={cp === tp}
                      aria-label='Next page'
                    >
                      Next ›
                    </button>
                    <button
                      className='pagination-button'
                      onClick={() => goToPage(tp)}
                      disabled={cp === tp}
                      aria-label='Last page'
                    >
                      Last »
                    </button>
                    {/* Quick jump */}
                    <QuickJump totalPages={tp} currentPage={cp} />
                  </>
                );
              })()}
            </nav>
          )}

          {/* Results info */}
          <div className='results-info'>
            {total === 0
              ? 'No campaigns found'
              : `Showing ${startIndex}-${endIndex} of ${total} campaigns`}
          </div>
          {/* Edit Dialog (simple accessible modal) */}
          {campaignEditState.value.dialogOpen && (
            <CampaignUpsertDialog onClose={closeEditDialog} />
          )}
        </>
      )}
      {deleteDialog.open && (
        <CampaignDeleteDialog
          name={deleteDialog.name}
          onCancel={closeDeleteDialog}
          onConfirm={confirmDelete}
        />
      )}
    </section>
  );
};

export default CampaignList;

// Helper to build pagination range with ellipses.
// Ensures first and last pages are always visible, with siblings around current page.
function buildPaginationRange(current, total, siblingCount = 1) {
  const totalNumbers = siblingCount * 2 + 5; // first, last, current, 2 siblings, and 2 ellipses possible
  if (total <= totalNumbers) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const leftSibling = Math.max(current - siblingCount, 1);
  const rightSibling = Math.min(current + siblingCount, total);

  const showLeftEllipsis = leftSibling > 2;
  const showRightEllipsis = rightSibling < total - 1;

  const range = [];
  range.push(1);
  if (showLeftEllipsis) {
    range.push('…');
  }
  for (let i = leftSibling; i <= rightSibling; i++) {
    if (i !== 1 && i !== total) range.push(i);
  }
  if (showRightEllipsis) {
    range.push('…');
  }
  if (total !== 1) range.push(total);
  return range;
}

// Quick jump component (inline for simplicity)
function QuickJump({ totalPages }) {
  return (
    <form
      aria-label='Quick page jump'
      onSubmit={(e) => {
        e.preventDefault();
        const raw = campaignEditState.value.quickJumpInput;
        const num = parseInt(raw, 10);
        if (!isNaN(num) && num >= 1 && num <= totalPages) {
          if (typeof window !== 'undefined') {
            window.dispatchEvent(
              new CustomEvent('campaignJumpPage', { detail: { page: num } })
            );
          }
          setQuickJumpInput('');
        }
      }}
      style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}
    >
      <label className='sr-only' htmlFor='quick-jump-input'>
        Jump to page
      </label>
      <input
        id='quick-jump-input'
        type='number'
        min={1}
        max={totalPages}
        placeholder='Page#'
        value={campaignEditState.value.quickJumpInput}
        onChange={(e) => setQuickJumpInput(e.target.value)}
        style={{ width: '70px', height: '34px', lineHeight: '34px' }}
      />
      <button type='submit' className='pagination-button'>
        Go
      </button>
      <span style={{ fontSize: '0.75rem' }}>of {totalPages}</span>
    </form>
  );
}

QuickJump.propTypes = {
  totalPages: PropTypes.number.isRequired,
};
