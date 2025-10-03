import '@testing-library/jest-dom';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import Ads from '../../components/Ads';
import { vi, test, beforeEach, afterEach, expect } from 'vitest';
import { resetAdsDashboard } from '../../signals/adsSignals';

beforeEach(() => {
  // No network fetch required for ads synthetic metrics, but mock fetch anyway
  global.fetch = vi.fn(() =>
    Promise.resolve({ ok: true, json: () => Promise.resolve({}) })
  );
  resetAdsDashboard();
});

afterEach(() => {
  vi.resetAllMocks();
});

test('renders ads view with default ad row', async () => {
  render(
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
    expect(screen.getByText(/Ads for Red-000 Campaign/i)).toBeInTheDocument()
  );
  expect(screen.getByText('Ad 1')).toBeInTheDocument();
});

test('can add an ad and see two rows', async () => {
  render(
    <MemoryRouter initialEntries={['/ads/0/Red-000']}>
      <Routes>
        <Route
          path='/ads/:cid/:cname'
          element={<Ads disablePolling={true} />}
        />
      </Routes>
    </MemoryRouter>
  );
  await screen.findByText(/Ads for Red-000 Campaign/i);
  const input = screen.getByPlaceholderText(/new ad name/i);
  const addBtn = screen.getByRole('button', { name: /add ad/i });
  fireEvent.change(input, { target: { value: 'Second Ad' } });
  fireEvent.click(addBtn);
  await waitFor(() =>
    expect(screen.getByText('Second Ad')).toBeInTheDocument()
  );
});

test('delete ad requires confirmation dialog', async () => {
  render(
    <MemoryRouter initialEntries={['/ads/0/Red-000']}>
      <Routes>
        <Route
          path='/ads/:cid/:cname'
          element={<Ads disablePolling={true} />}
        />
      </Routes>
    </MemoryRouter>
  );
  await screen.findByText(/Ads for Red-000 Campaign/i);
  const input = screen.getByPlaceholderText(/new ad name/i);
  const addBtn = screen.getByRole('button', { name: /add ad/i });
  fireEvent.change(input, { target: { value: 'Temp Ad' } });
  fireEvent.click(addBtn);
  await screen.findByText('Temp Ad');
  const deleteBtnTemp = screen.getByRole('button', {
    name: /delete ad temp ad/i,
  });
  fireEvent.click(deleteBtnTemp);
  await screen.findByRole('dialog');
  expect(
    screen.getByText(/Are you sure you want to delete the ad/i)
  ).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: /cancel deleting ad/i }));
  await waitFor(() =>
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  );
  fireEvent.click(deleteBtnTemp);
  await screen.findByRole('dialog');
  fireEvent.click(screen.getByRole('button', { name: /confirm delete ad/i }));
  await waitFor(() => {
    expect(
      screen.queryByRole('button', { name: /delete ad temp ad/i })
    ).not.toBeInTheDocument();
    expect(screen.queryByText('Temp Ad')).not.toBeInTheDocument();
  });
});

test('attempting to delete the only ad shows info dialog', async () => {
  render(
    <MemoryRouter initialEntries={['/ads/0/Red-000']}>
      <Routes>
        <Route
          path='/ads/:cid/:cname'
          element={<Ads disablePolling={true} />}
        />
      </Routes>
    </MemoryRouter>
  );
  await screen.findByText(/Ads for Red-000 Campaign/i);
  const deleteBtn = screen.getByRole('button', { name: /delete ad ad 1/i });
  fireEvent.click(deleteBtn);
  const dialog = await screen.findByRole('dialog');
  expect(dialog).toBeInTheDocument();
  expect(
    screen.getByText(/You must have at least one ad for a campaign/i)
  ).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: /close dialog/i }));
  await waitFor(() =>
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  );
});
