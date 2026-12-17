'use client';

import type { ChangePasswordInput, UpdateProfileInput } from '@nexatech/shared';
import { useMutation } from '@tanstack/react-query';

import { apiFetch } from '@/lib/api';

export const useUpdateProfile = () =>
  useMutation({
    mutationFn: (body: UpdateProfileInput) => apiFetch('/account', { method: 'PATCH', body }),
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
