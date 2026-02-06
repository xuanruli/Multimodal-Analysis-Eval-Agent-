/**
 * User authentication types
 */

export interface LoginUser {
  openId: string;
  name: string | null;
  email: string | null;
  avatarUrl: string | null;
}

/**
 * Authentication state interface
 */
export interface AuthState {
  user: LoginUser | null;
  isLoading: boolean;
  isError: boolean;
  isAuthenticated: boolean;
}

/**
 * Cached user data structure
 */
export interface CachedUserData {
  data: LoginUser;
  timestamp: number;
}

/**
 * Authentication error types
 */
export enum AuthErrorCode {
  INVALID_TOKEN = 'INVALID_TOKEN',
  TOKEN_EXPIRED = 'TOKEN_EXPIRED',
  UNAUTHORIZED = 'UNAUTHORIZED',
  NETWORK_ERROR = 'NETWORK_ERROR',
  UNKNOWN_ERROR = 'UNKNOWN_ERROR',
}

export class AuthError extends Error {
  constructor(
    message: string,
    public code: AuthErrorCode,
    public statusCode?: number
  ) {
    super(message);
    this.name = 'AuthError';
  }
}

