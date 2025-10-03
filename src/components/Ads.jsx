import { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { useSignals } from '@preact/signals-react/runtime';
import { useParams } from 'react-router-dom';
import { campaignColors, resolveCampaignBase } from '../utils/campaignColors';
import { campaigns } from '../signals/campaignsSignals';
import {
  ads,
  loading,
  error,
  iteration,
  startAdsPolling,
  stopAdsPolling,
  addAd,
  removeAd,
} from '../signals/adsSignals';
import AdDeleteDialog from './AdDeleteDialog';

export default function Ads({ disablePolling = false, pollingIntervalMs }) {
  useSignals();
  const { cid, cname } = useParams();
  const newAdRef = useRef(null);
  const [deleteDialog, setDeleteDialog] = useState({
    open: false,
    id: null,
    name: '',
    mode: 'confirm', // 'confirm' | 'info'
  });
  const [isSmallScreen, setIsSmallScreen] = useState(
    typeof window !== 'undefined' ? window.innerWidth < 500 : false
  );
  useEffect(() => {
    const handler = () => setIsSmallScreen(window.innerWidth < 500);
    window.addEventListener('resize', handler);
    return () => window.removeEventListener('resize', handler);
  }, []);

  useEffect(() => {
    startAdsPolling({
      campaignId: Number(cid),
      poll: !disablePolling,
      pollingIntervalMs,
    });
    return () => stopAdsPolling();
  }, [cid, disablePolling, pollingIntervalMs]);

  if (loading.value) return <p>Loading...</p>;
  if (error.value) return <div className='error'>{error.value}</div>;

  // Color resolution (reuse campaign logic)
  const base = resolveCampaignBase(cname);
  let colorsConfig = campaignColors[base] || campaignColors.Default;
  const numericId = Number(cid);
  const currentCampaign = (campaigns.value || []).find(
    (c) => c.id === numericId && c.name === cname
  );
  if (currentCampaign) {
    if (currentCampaign.bgColor || currentCampaign.color) {
      colorsConfig = {
        ...colorsConfig,
        bg: currentCampaign.bgColor || currentCampaign.color || colorsConfig.bg,
      };
    }
    if (currentCampaign.textColor) {
      colorsConfig = { ...colorsConfig, label: currentCampaign.textColor };
    }
  }

  const handleAddAd = (e) => {
    e.preventDefault();
    const val = newAdRef.current?.value || '';
    const res = addAd(val, Number(cid));
    if (!res.ok) {
      alert(res.error);
    } else if (newAdRef.current) {
      newAdRef.current.value = '';
    }
  };

  return (
    <main aria-labelledby='ads-dashboard-title' className='container'>
      <h2 id='ads-dashboard-title'>Ads for {cname} Campaign</h2>
      <form
        onSubmit={handleAddAd}
        style={{
          marginBottom: '1rem',
          display: 'flex',
          gap: '0.5rem',
          alignItems: 'center',
        }}
      >
        <label htmlFor='new-ad-name' className='sr-only'>
          New ad name
        </label>
        <input
          id='new-ad-name'
          ref={newAdRef}
          placeholder='New ad name'
          className='filter-input'
        />
        <button type='submit' className='action-button'>
          Add Ad
        </button>
      </form>
      <div style={{ fontSize: '0.8rem', marginBottom: '0.5rem' }}>
        Iteration: {iteration.value}
      </div>
      <div className='ads-table-wrapper' style={{ overflowX: 'auto' }}>
        <table
          className='ads-table'
          style={{ width: '100%', borderCollapse: 'collapse' }}
        >
          <thead>
            <tr>
              <th className='col-ad-id'>ID</th>
              <th className='col-ad-name'>Name</th>
              <th className='col-ad-timp'>Total Impressions</th>
              <th className='col-ad-tclk'>Total Clicks</th>
              <th className='col-ad-tctr'>Total CTR (%)</th>
              <th className='col-ad-tusr'>Total Users</th>
              <th className='col-ad-iter'>Iteration</th>
              <th className='col-ad-rimp'>Recent Impr.</th>
              <th className='col-ad-rclk'>Recent Clicks</th>
              <th className='col-ad-rctr'>Recent CTR (%)</th>
              <th className='col-ad-rusr'>Recent Users</th>
              <th className='col-ad-actions'>Actions</th>
            </tr>
          </thead>
          <tbody>
            {ads.value.map((ad) => {
              const impressions = ad.data.reduce(
                (s, m) => s + (m.impressions || 0),
                0
              );
              const clicks = ad.data.reduce((s, m) => s + (m.clicks || 0), 0);
              const users = ad.data.reduce((s, m) => s + (m.users || 0), 0);
              const ctrTotal = impressions
                ? ((clicks / impressions) * 100).toFixed(2)
                : '0.00';
              const recent = ad.data[ad.data.length - 1] || {};
              const recentCtr = recent.impressions
                ? ((recent.clicks / recent.impressions) * 100).toFixed(2)
                : '-';
              return (
                <tr
                  key={ad.adId}
                  className='ad-row'
                  style={{
                    background: colorsConfig.bg,
                    color: colorsConfig.label,
                  }}
                >
                  <td className='col-ad-id'>{ad.adId}</td>
                  <td className='col-ad-name'>{ad.name}</td>
                  <td className='col-ad-timp'>{impressions}</td>
                  <td className='col-ad-tclk'>{clicks}</td>
                  <td className='col-ad-tctr'>{ctrTotal}</td>
                  <td className='col-ad-tusr'>{users}</td>
                  <td className='col-ad-iter'>{iteration.value}</td>
                  <td className='col-ad-rimp'>{recent.impressions ?? '-'}</td>
                  <td className='col-ad-rclk'>{recent.clicks ?? '-'}</td>
                  <td className='col-ad-rctr'>{recentCtr}</td>
                  <td className='col-ad-rusr'>{recent.users ?? '-'}</td>
                  <td className='col-ad-actions'>
                    <button
                      type='button'
                      className='action-button danger'
                      aria-label={`Delete ad ${ad.name}`}
                      onClick={() => {
                        if (ads.value.length <= 1) {
                          setDeleteDialog({
                            open: true,
                            id: ad.adId,
                            name: ad.name,
                            mode: 'info',
                          });
                        } else {
                          setDeleteDialog({
                            open: true,
                            id: ad.adId,
                            name: ad.name,
                            mode: 'confirm',
                          });
                        }
                      }}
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

      {isSmallScreen && (
        <div className='ads-cards' role='list' aria-label='Ads cards'>
          {ads.value.map((ad) => {
            const impressions = ad.data.reduce(
              (s, m) => s + (m.impressions || 0),
              0
            );
            const clicks = ad.data.reduce((s, m) => s + (m.clicks || 0), 0);
            const users = ad.data.reduce((s, m) => s + (m.users || 0), 0);
            const ctrTotal = impressions
              ? ((clicks / impressions) * 100).toFixed(2)
              : '0.00';
            const recent = ad.data[ad.data.length - 1] || {};
            const recentCtr = recent.impressions
              ? ((recent.clicks / recent.impressions) * 100).toFixed(2)
              : '-';
            return (
              <article
                key={ad.adId}
                className='ad-card'
                role='listitem'
                aria-label={`Ad ${ad.name}`}
                style={{
                  background: colorsConfig.bg,
                  color: colorsConfig.label,
                }}
              >
                <header className='ad-card-header'>
                  <div className='ad-card-name'>{ad.name}</div>
                  <div className='ad-card-meta'>#{ad.adId}</div>
                </header>
                <div className='ad-card-body'>
                  <div className='ad-card-row'>
                    <span className='label'>Impr:</span>
                    <span>{impressions}</span>
                  </div>
                  <div className='ad-card-row'>
                    <span className='label'>Clicks:</span>
                    <span>{clicks}</span>
                  </div>
                  <div className='ad-card-row'>
                    <span className='label'>CTR:</span>
                    <span>{ctrTotal}</span>
                  </div>
                  <div className='ad-card-row'>
                    <span className='label'>Users:</span>
                    <span>{users}</span>
                  </div>
                  <details>
                    <summary>Recent</summary>
                    <div className='ad-card-row'>
                      <span className='label'>Impr:</span>
                      <span>{recent.impressions ?? '-'}</span>
                    </div>
                    <div className='ad-card-row'>
                      <span className='label'>Clicks:</span>
                      <span>{recent.clicks ?? '-'}</span>
                    </div>
                    <div className='ad-card-row'>
                      <span className='label'>CTR:</span>
                      <span>{recentCtr}</span>
                    </div>
                    <div className='ad-card-row'>
                      <span className='label'>Users:</span>
                      <span>{recent.users ?? '-'}</span>
                    </div>
                  </details>
                </div>
                <div className='ad-card-actions'>
                  <button
                    type='button'
                    className='action-button danger'
                    aria-label={`Delete ad ${ad.name}`}
                    onClick={() => {
                      if (ads.value.length <= 1) {
                        setDeleteDialog({
                          open: true,
                          id: ad.adId,
                          name: ad.name,
                          mode: 'info',
                        });
                      } else {
                        setDeleteDialog({
                          open: true,
                          id: ad.adId,
                          name: ad.name,
                          mode: 'confirm',
                        });
                      }
                    }}
                  >
                    Delete
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
      {deleteDialog.open && (
        <AdDeleteDialog
          name={deleteDialog.name}
          mode={deleteDialog.mode}
          onCancel={() =>
            setDeleteDialog({
              open: false,
              id: null,
              name: '',
              mode: 'confirm',
            })
          }
          onConfirm={
            deleteDialog.mode === 'confirm'
              ? () => {
                  if (deleteDialog.id != null) {
                    const res = removeAd(deleteDialog.id);
                    if (!res.ok) alert(res.error);
                  }
                  setDeleteDialog({
                    open: false,
                    id: null,
                    name: '',
                    mode: 'confirm',
                  });
                }
              : undefined
          }
        />
      )}
    </main>
  );
}

Ads.propTypes = {
  disablePolling: PropTypes.bool,
  pollingIntervalMs: PropTypes.number,
};
