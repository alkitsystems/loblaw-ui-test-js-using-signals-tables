import PropTypes from 'prop-types';

export default function CampaignDeleteDialog({ name, onCancel, onConfirm }) {
  return (
    <div
      className='modal-backdrop'
      role='dialog'
      aria-modal='true'
      aria-labelledby='delete-campaign-title'
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div className='modal' style={{ maxWidth: '420px' }}>
        <h3 id='delete-campaign-title'>Delete Campaign</h3>
        <p style={{ marginTop: 0 }}>
          Are you sure you want to permanently delete <strong>{name}</strong>?
          This action cannot be undone.
        </p>
        <div className='modal-actions' style={{ justifyContent: 'flex-end' }}>
          <button
            type='button'
            className='action-button secondary'
            onClick={onCancel}
            aria-label='Cancel delete campaign'
          >
            Cancel
          </button>
          <button
            type='button'
            className='action-button danger'
            onClick={onConfirm}
            aria-label={`Confirm delete campaign ${name}`}
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}

CampaignDeleteDialog.propTypes = {
  name: PropTypes.string.isRequired,
  onCancel: PropTypes.func.isRequired,
  onConfirm: PropTypes.func.isRequired,
};
