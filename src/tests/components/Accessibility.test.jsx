import '@testing-library/jest-dom';
import { render, waitFor, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { axe, toHaveNoViolations } from 'jest-axe';
import { expect, test, beforeEach, afterEach, vi } from 'vitest';
import CampaignList from '../../components/CampaignList';
import Login from '../../components/Login';
import NavBar from '../../components/NavBar';
import Ads from '../../components/Ads';
import AdDeleteDialog from '../../components/AdDeleteDialog';
import { resetAdsDashboard } from '../../signals/adsSignals';
import { AuthProvider } from '../../context/AuthContext';
import { campaignColors } from '../../utils/campaignColors';

expect.extend(toHaveNoViolations);

// We no longer mock AuthContext; tests use real provider with optional defaultUser

const mockCampaigns = [
  { id: 0, name: 'Red-000', bgColor: campaignColors.Red.bg },
  { id: 1, name: 'Blue-000', bgColor: campaignColors.Blue.bg },
];

const mockMetrics = {
  impressions: 10,
  clicks: 5,
  users: 3,
};

beforeEach(() => {
  vi.stubGlobal(
    'fetch',
    vi.fn((url) => {
      if (url === '/api/campaigns') {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve(mockCampaigns),
        });
      }
      if (url.startsWith('/api/campaigns/')) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve(mockMetrics),
        });
      }
      return Promise.resolve({ ok: false });
    })
  );
  resetAdsDashboard();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

test('CampaignList has no basic accessibility violations', async () => {
  const { container } = render(
    <MemoryRouter initialEntries={['/']}>
      <CampaignList />
    </MemoryRouter>
  );
  await waitFor(() =>
    expect(
      screen.getByRole('heading', { name: /campaigns/i })
    ).toBeInTheDocument()
  );
  const results = await axe(container);
  expect(results).toHaveNoViolations();
});

test('Login has no basic accessibility violations', async () => {
  const { container } = render(
    <AuthProvider>
      <MemoryRouter initialEntries={['/']}>
        <Login />
      </MemoryRouter>
    </AuthProvider>
  );
  await waitFor(() =>
    expect(screen.getByRole('heading', { name: /login/i })).toBeInTheDocument()
  );
  const results = await axe(container);
  expect(results).toHaveNoViolations();
});

test('NavBar has no basic accessibility violations (authenticated, ads view)', async () => {
  const { container } = render(
    <AuthProvider defaultUser='tester'>
      <MemoryRouter initialEntries={['/ads/0/Red-000']}>
        <NavBar />
      </MemoryRouter>
    </AuthProvider>
  );
  await waitFor(() =>
    expect(
      screen.getByRole('link', { name: /back to campaigns/i })
    ).toBeInTheDocument()
  );
  const results = await axe(container);
  expect(results).toHaveNoViolations();
});

test('Ads (default state) has no basic accessibility violations', async () => {
  const { container } = render(
    <MemoryRouter initialEntries={['/ads/0/Red-000']}>
      <Routes>
        <Route
          path='/ads/:cid/:cname'
          element={<Ads disablePolling={true} />}
        />
      </Routes>
    </MemoryRouter>
  );
  await waitFor(() =>
    expect(
      screen.getByRole('heading', { name: /ads for red-000 campaign/i })
    ).toBeInTheDocument()
  );
  const results = await axe(container);
  expect(results).toHaveNoViolations();
});

test('AdDeleteDialog confirm mode has no basic accessibility violations', async () => {
  const { container } = render(
    <AdDeleteDialog
      name='Sample Ad'
      mode='confirm'
      onCancel={() => {}}
      onConfirm={() => {}}
    />
  );
  await waitFor(() => screen.getByRole('dialog'));
  const results = await axe(container);
  expect(results).toHaveNoViolations();
});

test('AdDeleteDialog info mode (last ad) has no basic accessibility violations', async () => {
  const { container } = render(
    <AdDeleteDialog name='Ad 1' mode='info' onCancel={() => {}} />
  );
  await waitFor(() => screen.getByRole('dialog'));
  const results = await axe(container);
  expect(results).toHaveNoViolations();
});

test('Campaign delete dialog has no basic accessibility violations', async () => {
  // Render CampaignList then trigger delete dialog by simulating deleting first campaign row
  const { container } = render(
    <MemoryRouter initialEntries={['/']}>
      <CampaignList />
    </MemoryRouter>
  );
  await waitFor(() =>
    expect(
      screen.getByRole('heading', { name: /campaigns/i })
    ).toBeInTheDocument()
  );
  // Wait for at least one campaign row to appear (mock fetch returns 2)
  await waitFor(() => expect(screen.getByText('Red-000')).toBeInTheDocument());
  const deleteBtn = screen.getAllByRole('button', {
    name: /delete campaign/i,
  })[0];
  fireEvent.click(deleteBtn);
  await waitFor(() => screen.getByRole('dialog'));
  const results = await axe(container);
  expect(results).toHaveNoViolations();
});
