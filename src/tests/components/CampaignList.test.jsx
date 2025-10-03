import '@testing-library/jest-dom';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import CampaignList from '../../components/CampaignList';
import { resetCampaigns } from '../../signals/campaignsSignals';
import { vi, test, beforeEach, afterEach, expect } from 'vitest';

beforeEach(() => {
  global.fetch = vi.fn(() =>
    Promise.resolve({
      ok: true,
      json: () =>
        Promise.resolve([
          { id: 0, name: 'Red-000' },
          { id: 300, name: 'Green-000' },
        ]),
    })
  );
});

afterEach(() => {
  vi.resetAllMocks();
});

test('renders campaigns (bulk generated with suffixes)', async () => {
  render(
    <MemoryRouter>
      <CampaignList />
    </MemoryRouter>
  );
  const redMatches = await screen.findAllByText(/^Red-000$/i);
  expect(redMatches.length).toBeGreaterThan(0);
});

test('shows loading text while fetching', async () => {
  global.fetch = vi.fn(
    () =>
      new Promise((resolve) =>
        setTimeout(
          () =>
            resolve({
              ok: true,
              json: () =>
                Promise.resolve([
                  { id: 0, name: 'Red-000' },
                  { id: 300, name: 'Green-000' },
                ]),
            }),
          50
        )
      )
  );
  render(
    <MemoryRouter>
      <CampaignList />
    </MemoryRouter>
  );
  expect(screen.getByText('Loading...')).toBeInTheDocument();
  const redMatches = await screen.findAllByText(/^Red-000$/i);
  expect(redMatches.length).toBeGreaterThan(0);
});

test('shows error on fetch failure', async () => {
  localStorage.removeItem('campaigns-data-v1');
  resetCampaigns();
  global.fetch.mockImplementationOnce(() => Promise.resolve({ ok: false }));
  render(
    <MemoryRouter>
      <CampaignList />
    </MemoryRouter>
  );
  await waitFor(() => screen.getByText(/Failed to fetch campaigns/i));
  expect(screen.getByText(/Failed to fetch campaigns/i)).toBeInTheDocument();
});

test('action buttons have aria-labels', async () => {
  render(
    <MemoryRouter>
      <CampaignList />
    </MemoryRouter>
  );
  const actionButtons = await screen.findAllByRole('button', {
    name: /view ads for/i,
  });
  expect(actionButtons.length).toBeGreaterThan(0);
  actionButtons.forEach((btn) => {
    expect(btn).toHaveAttribute('aria-label');
  });
});

test('shows error on network failure', async () => {
  localStorage.removeItem('campaigns-data-v1');
  resetCampaigns();
  global.fetch.mockImplementationOnce(() =>
    Promise.reject(new Error('Network error'))
  );
  render(
    <MemoryRouter>
      <CampaignList />
    </MemoryRouter>
  );
  await waitFor(() => screen.getByText(/Network error/i));
  expect(screen.getByText(/Network error/i)).toBeInTheDocument();
});
