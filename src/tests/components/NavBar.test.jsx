import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../../context/AuthContext';
import NavBar from '../../components/NavBar';
import { test, expect } from 'vitest';

// No mock needed; we use AuthProvider with defaultUser to simulate an authenticated session

test('shows Hello and Logout when authenticated on ads dashboard', () => {
  render(
    <AuthProvider defaultUser='User!'>
      <MemoryRouter initialEntries={['/ads/0/Red-000']}>
        <NavBar />
      </MemoryRouter>
    </AuthProvider>
  );
  expect(screen.getByText(/Hello, User!/i)).toBeInTheDocument();
  expect(screen.getByText(/Logout/i)).toBeInTheDocument();
});
