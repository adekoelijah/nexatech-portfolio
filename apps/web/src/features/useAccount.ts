'use client';

import type {
  ChangePasswordInput,
  OAuthProvider,
  UpdatePreferencesInput,
  UpdateProfileInput,
} from '@nexatech/shared';
import { useMutation, useQuery } from '@tanstack/react-query';

import { apiFetch } from '@/lib/api';

export const useUpdateProfile = () =>
  useMutation({
    mutationFn: (body: UpdateProfileInput) => apiFetch('/account', { method: 'PATCH', body }),
  });

export const useUpdatePreferences = () =>
  useMutation({
    mutationFn: (body: UpdatePreferencesInput) =>
      apiFetch('/account/preferences', { method: 'PATCH', body }),
  });

export const useDisconnectProvider = () =>
  useMutation({
    mutationFn: (provider: OAuthProvider) =>
      apiFetch(`/account/connections/${provider}`, { method: 'DELETE' }),
  });

export const useChangePassword = () =>
  useMutation({
    mutationFn: (body: ChangePasswordInput) =>
      apiFetch('/account/password', { method: 'POST', body }),
  });

/** Signs out one other device, or every other device when no id is given. */
export const useRevokeSessions = () =>
  useMutation({
    mutationFn: (id?: string) =>
      apiFetch(id ? `/account/sessions/${id}` : '/account/sessions', { method: 'DELETE' }),
  });

/** Which sign-in providers the API has set up. */
export const useOAuthProviders = () =>
  useQuery({
    queryKey: ['oauth-providers'],
    queryFn: () => apiFetch<Record<OAuthProvider, boolean>>('/auth/oauth/providers'),
    staleTime: 5 * 60_000,
    retry: 1,
  });
