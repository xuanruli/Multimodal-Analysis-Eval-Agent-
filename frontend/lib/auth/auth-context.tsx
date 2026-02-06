'use client';

/**
 * AuthContext - React Context for authentication state
 * Provides authentication state and methods to the entire application
 */

import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useState,
} from 'react';
import { LoginUser } from './types';

interface AuthContextType {
  // User state
  user: LoginUser | null;
  isLoading: boolean;
  isError: boolean;
  isAuthenticated: boolean;

  // Auth methods
  login: () => void;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const MOCK_USER: LoginUser = {
  name: 'Guest User',
  email: 'guest@example.com',
  avatarUrl: '', // Optional: add a default avatar URL
  openId: 'guest-openid',
};

export function AuthProvider({ children }: { children: ReactNode }) {
  // Always authenticated as guest
  const [user, setUser] = useState<LoginUser | null>(MOCK_USER);
  const [isLoading, setIsLoading] = useState(false);
  const [isError, setIsError] = useState(false);

  // Login: No-op
  const login = useCallback(() => {
    console.log('Login called (mock)');
  }, []);

  // Logout: No-op
  const logout = useCallback(() => {
    console.log('Logout called (mock)');
  }, []);

  // Refresh user data: No-op
  const refreshUser = useCallback(async () => {
    console.log('Refresh user called (mock)');
  }, []);

  const isAuthenticated = true;

  const contextValue: AuthContextType = {
    user,
    isLoading,
    isError,
    isAuthenticated,
    login,
    logout,
    refreshUser,
  };

  return (
    <AuthContext.Provider value={contextValue}>{children}</AuthContext.Provider>
  );
}

/**
 * Hook to access auth context
 * @throws Error if used outside of AuthProvider
 */
export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
