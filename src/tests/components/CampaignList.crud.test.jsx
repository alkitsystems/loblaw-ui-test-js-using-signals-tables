import '@testing-library/jest-dom';
import {
  render,
  screen,
  fireEvent,
  waitFor,
  within,
} from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, afterEach, vi, test, expect } from 'vitest';
import CampaignList from '../../components/CampaignList';
import { resetCampaigns } from '../../signals/campaignsSignals';
import { resetCampaignListUi } from '../../signals/campaignListUiSignals';

beforeEach(() => {
  localStorage.clear();
  resetCampaigns();
  resetCampaignListUi();
  global.fetch = vi.fn(() =>
    Promise.resolve({
      ok: true,
      json: () =>
        Promise.resolve([
          { id: 0, name: 'Red-000' },
          { id: 1, name: 'Blue-000' },
        ]),
    })
  );
});

afterEach(() => {
  vi.resetAllMocks();
});

test('can add a campaign and persists to localStorage', async () => {
  render(
    <MemoryRouter>
      <CampaignList />
    </MemoryRouter>
  );
  await waitFor(() => screen.getAllByText(/Red-000|Blue-000/));
  fireEvent.click(screen.getByRole('button', { name: /^add campaign$/i }));
  const dialog = await screen.findByRole('dialog', { name: /add campaign/i });
  const nameInput = within(dialog).getByLabelText(/name/i);
  fireEvent.change(nameInput, { target: { value: 'Charlie' } });
  const addBtn = within(dialog).getByRole('button', { name: /add campaign/i });
  fireEvent.click(addBtn);
  const filter = screen.getByLabelText(/Filter campaigns/i);
  fireEvent.change(filter, { target: { value: 'Charlie' } });
  await waitFor(() => screen.getByText('Charlie'));
  const stored = JSON.parse(localStorage.getItem('campaigns-data-v1'));
  expect(stored.some((c) => c.name === 'Charlie')).toBe(true);
});

test('can edit a campaign name', async () => {
  render(
    <MemoryRouter>
      <CampaignList />
    </MemoryRouter>
  );
  await screen.findByText('Red-000');
  const editBtn = screen.getByRole('button', {
    name: /edit campaign red-000/i,
  });
  fireEvent.click(editBtn);
  const dialog = await screen.findByRole('dialog', { name: /edit campaign/i });
  const input = within(dialog).getByLabelText(/name/i);
  fireEvent.change(input, { target: { value: 'Red-000-Edited' } });
  const saveBtn = screen.getByRole('button', {
    name: /save campaign changes/i,
  });
  fireEvent.click(saveBtn);
  await waitFor(() => screen.getByText('Red-000-Edited'));
});

test('can delete a campaign', async () => {
  render(
    <MemoryRouter>
      <CampaignList />
    </MemoryRouter>
  );
  // Wait for table row
  await screen.findByText('Red-000');
  const delBtn = screen.getByRole('button', {
    name: /delete campaign red-000/i,
  });
  fireEvent.click(delBtn);
  // Delete confirmation dialog appears
  const deleteDialog = await screen.findByRole('dialog', {
    name: /delete campaign/i,
  });
  // Ensure campaign name appears in dialog body
  expect(within(deleteDialog).getByText('Red-000')).toBeInTheDocument();
  const confirmBtn = within(deleteDialog).getByRole('button', {
    name: /confirm delete campaign red-000/i,
  });
  fireEvent.click(confirmBtn);
  // Wait until the campaign name no longer appears in any table cell
  await waitFor(() => {
    const cells = screen.queryAllByRole('cell');
    const found = cells.some((c) => c.textContent === 'Red-000');
    expect(found).toBe(false);
  });
});
