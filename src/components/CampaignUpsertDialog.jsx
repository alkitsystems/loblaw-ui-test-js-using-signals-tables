import { useEffect, useRef, useCallback } from 'react';
import PropTypes from 'prop-types';
import { useSignals } from '@preact/signals-react/runtime';
import {
  campaignEditState,
  updateCampaignEdit,
  closeEditing,
} from '../signals/campaignListEditSignals';
import { addCampaign, updateCampaign } from '../signals/campaignsSignals';

export default function CampaignUpsertDialog({ onClose }) {
  useSignals();
  const dialogRef = useRef(null);

  const handleClose = useCallback(() => {
    closeEditing();
    if (onClose) onClose();
  }, [onClose]);

  // Focus trap + ESC handling (dependency includes handleClose)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        handleClose();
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
  }, [handleClose]);

  const {
    editingId,
    name,
    bgColor,
    textColor,
    startDate,
    endDate,
    isActive,
    baseMappedBg,
    hadCustom,
  } = campaignEditState.value;

  return (
    <div
      className='modal-backdrop'
      role='dialog'
      aria-modal='true'
      aria-labelledby='edit-campaign-title'
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div className='modal' ref={dialogRef}>
        <h3 id='edit-campaign-title'>
          {editingId == null ? 'Add Campaign' : 'Edit Campaign'}
        </h3>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim()) {
              alert('Name required');
              return;
            }
            if (startDate && endDate && startDate > endDate) {
              alert(
                'End Date cannot be before Start Date. It has been adjusted.'
              );
              updateCampaignEdit({ endDate: startDate });
              return; // user re-submits after correction
            }
            if (editingId == null) {
              const res = addCampaign(
                name,
                bgColor || null,
                textColor || null,
                startDate,
                endDate,
                isActive
              );
              if (!res.ok) {
                alert(res.error);
                return;
              }
            } else {
              let bgToSave = bgColor || null;
              if (!hadCustom && baseMappedBg && bgColor === baseMappedBg) {
                bgToSave = null;
              }
              const res = updateCampaign(
                editingId,
                name,
                bgToSave,
                textColor || null,
                startDate,
                endDate,
                isActive
              );
              if (!res.ok) {
                alert(res.error);
                return;
              }
            }
            handleClose();
          }}
          className='edit-form'
        >
          <label htmlFor='edit-campaign-name'>Name</label>
          <input
            id='edit-campaign-name'
            value={name}
            onChange={(e) => updateCampaignEdit({ name: e.target.value })}
            autoFocus
          />
          <label htmlFor='edit-start-date'>Start Date</label>
          <input
            id='edit-start-date'
            type='date'
            value={startDate || new Date().toISOString().slice(0, 10)}
            onChange={(e) => updateCampaignEdit({ startDate: e.target.value })}
          />
          <label htmlFor='edit-end-date'>End Date</label>
          <input
            id='edit-end-date'
            type='date'
            value={
              endDate || startDate || new Date().toISOString().slice(0, 10)
            }
            onChange={(e) => updateCampaignEdit({ endDate: e.target.value })}
          />
          <label htmlFor='edit-is-active'>Active</label>
          <input
            id='edit-is-active'
            type='checkbox'
            checked={!!isActive}
            onChange={(e) => updateCampaignEdit({ isActive: e.target.checked })}
          />
          <label htmlFor='edit-campaign-bg'>Background Color</label>
          <input
            id='edit-campaign-bg'
            type='color'
            value={bgColor || '#ffffff'}
            onChange={(e) => updateCampaignEdit({ bgColor: e.target.value })}
            title='Pick campaign background color'
            style={{
              width: '40px',
              height: '40px',
              padding: 0,
              border: '1px solid #ccc',
              borderRadius: 4,
              boxSizing: 'border-box',
            }}
          />
          <label htmlFor='edit-campaign-text'>Text Color</label>
          <input
            id='edit-campaign-text'
            type='color'
            value={textColor || '#000000'}
            onChange={(e) => updateCampaignEdit({ textColor: e.target.value })}
            title='Pick campaign text color'
            style={{
              width: '40px',
              height: '40px',
              padding: 0,
              border: '1px solid #ccc',
              borderRadius: 4,
              boxSizing: 'border-box',
            }}
          />
          <div className='modal-actions'>
            <button
              type='submit'
              className='action-button'
              aria-label={
                editingId == null ? 'Add campaign' : 'Save campaign changes'
              }
            >
              {editingId == null ? 'Add' : 'Save'}
            </button>
            <button
              type='button'
              className='action-button secondary'
              onClick={handleClose}
              aria-label='Cancel editing campaign'
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

CampaignUpsertDialog.propTypes = {
  onClose: PropTypes.func,
};
