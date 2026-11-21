"use client";

import { useAuth } from "./useAuth";

/**
 * Hook to get the currently logged-in user from the AuthContext.
 * 
 * @example
 * const { user, loading, isAuthenticated } = useCurrentUser();
 */
export const useCurrentUser = () => {
  const { user, loading } = useAuth();

  return {
    user,
    loading,
    isAuthenticated: !!user,
  };
};
