import { render, act } from '@testing-library/react';
import { AuthProvider } from '../../context/AuthContext';
import { useAuth } from '../../context/useAuth';
import { test, expect } from 'vitest';

function TestComponent() {
  const { isAuthenticated, login, logout } = useAuth();
  return (
    <div>
      <span data-testid='auth'>{isAuthenticated ? 'yes' : 'no'}</span>
      <button onClick={() => login('admin', 'password')}>Login</button>
      <button onClick={logout}>Logout</button>
    </div>
  );
}

test('auth context login/logout', () => {
  const { getByText, getByTestId } = render(
    <AuthProvider>
      <TestComponent />
    </AuthProvider>
  );
  expect(getByTestId('auth').textContent).toBe('no');
  act(() => getByText('Login').click());
  expect(getByTestId('auth').textContent).toBe('yes');
  act(() => getByText('Logout').click());
  expect(getByTestId('auth').textContent).toBe('no');
});
