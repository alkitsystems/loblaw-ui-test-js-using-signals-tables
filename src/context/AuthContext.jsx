import { createContext } from 'react';
import { useSignals } from '@preact/signals-react/runtime';
import PropTypes from 'prop-types';
import { isAuthenticated, usernameSignal } from './authState';

AuthProvider.propTypes = {
  children: PropTypes.node,
  /** Optional: for tests – sets an initial authenticated user */
  defaultUser: PropTypes.string,
};

const AuthContext = createContext();
export default AuthContext;

export function AuthProvider({ children, defaultUser }) {
  useSignals();

  // Test helper: allow injecting an already-authenticated user
  if (defaultUser && !isAuthenticated.value) {
    isAuthenticated.value = true;
    usernameSignal.value = defaultUser;
  }

  const login = (username, password) => {
    // Replace with real authentication logic
    if (username === 'admin' && password === 'password') {
      isAuthenticated.value = true;
      usernameSignal.value = username;
      localStorage.setItem('username', username);
      return true;
    }
    return false;
  };

  const logout = () => {
    isAuthenticated.value = false;
    usernameSignal.value = '';
    localStorage.removeItem('username');
  };

  return (
    <AuthContext.Provider
      value={{
        isAuthenticated: isAuthenticated.value,
        username: usernameSignal.value,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
