import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { authApi } from '../auth.api.js';

export const AUTH_QUERY_KEY = ['auth', 'me'];

export function useCurrentUser() {
  return useQuery({
    queryKey: AUTH_QUERY_KEY,
    queryFn: authApi.me,
    staleTime: 5 * 60 * 1000,
    retry: false,
  });
}

export function useLogin() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  return useMutation({
    mutationFn: authApi.login,
    onSuccess: (user) => {
      // Clear any stale cache from a previous user before setting new identity.
      queryClient.clear();
      queryClient.setQueryData(AUTH_QUERY_KEY, user);
      toast.success(`Welcome back, ${user.name.split(' ')[0]}!`);
      navigate('/dashboard', { replace: true });
    },
  });
}

export function useRegister() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  return useMutation({
    mutationFn: authApi.register,
    onSuccess: (user) => {
      queryClient.clear();
      queryClient.setQueryData(AUTH_QUERY_KEY, user);
      toast.success('Account created! Welcome to ApplyFlow.');
      navigate('/dashboard', { replace: true });
    },
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  return useMutation({
    mutationFn: authApi.logout,
    onSuccess: () => {
      queryClient.clear();
      queryClient.setQueryData(AUTH_QUERY_KEY, null);
      toast.success('You have been signed out.');
      navigate('/login', { replace: true });
    },
    onError: () => {
      queryClient.clear();
      queryClient.setQueryData(AUTH_QUERY_KEY, null);
      navigate('/login', { replace: true });
    },
  });
}
