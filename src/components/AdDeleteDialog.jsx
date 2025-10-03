import PropTypes from 'prop-types';
import { useEffect, useRef } from 'react';

// mode: 'confirm' | 'info'
export default function AdDeleteDialog({
  name,
  onCancel,
  onConfirm,
  mode = 'confirm',
}) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (el) {
      const btn = el.querySelector('button');
      if (btn) btn.focus();
    }
    const handler = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onCancel();
      }
      if (e.key === 'Tab') {
        const root = ref.current;
        if (!root) return;
        const focusables = root.querySelectorAll(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea, [tabindex]:not([tabindex="-1"])'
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
    document.addEventListener('keydown', handler, true);
    return () => document.removeEventListener('keydown', handler, true);
  }, [onCancel]);

  return (
    <div
      className='modal-backdrop'
      role='dialog'
      aria-modal='true'
      aria-labelledby='delete-ad-title'
      aria-describedby='delete-ad-desc'
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div className='modal' ref={ref} style={{ maxWidth: '440px' }}>
        <h3 id='delete-ad-title'>
          {mode === 'info' ? 'Cannot Delete Last Ad' : 'Delete Ad'}
        </h3>
        {mode === 'info' ? (
          <p id='delete-ad-desc' style={{ lineHeight: 1.4 }}>
            You must have at least one ad for a campaign. Create another ad
            before deleting <strong>{name}</strong>.
          </p>
        ) : (
          <p id='delete-ad-desc' style={{ lineHeight: 1.4 }}>
            Are you sure you want to delete the ad <strong>{name}</strong>? This
            action cannot be undone.
          </p>
        )}
        <div className='modal-actions'>
          {mode === 'confirm' && (
            <button
              type='button'
              className='action-button danger'
              onClick={onConfirm}
              aria-label={`Confirm delete ad ${name}`}
            >
              Delete
            </button>
          )}
          <button
            type='button'
            className='action-button secondary'
            onClick={onCancel}
            aria-label={mode === 'info' ? 'Close dialog' : 'Cancel deleting ad'}
          >
            {mode === 'info' ? 'Close' : 'Cancel'}
          </button>
        </div>
      </div>
    </div>
  );
}

AdDeleteDialog.propTypes = {
  name: PropTypes.string.isRequired,
  onCancel: PropTypes.func.isRequired,
  onConfirm: PropTypes.func,
  mode: PropTypes.oneOf(['confirm', 'info']),
};
