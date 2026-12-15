'use client';

import {
  meSchema,
  type EmailOnlyInput,
  type LoginInput,
  type ResetPasswordInput,
  type SignupInput,
  type TokenOnlyInput,
} from '@nexatech/shared';
import { useMutation } from '@tanstack/react-query';

import { apiFetch } from '@/lib/api';

export const useLogin = () =>
  useMutation({
    mutationFn: (body: LoginInput) =>
      apiFetch('/auth/login', { method: 'POST', body, schema: meSchema }),
  });

export const useSignup = () =>
  useMutation({
    mutationFn: (body: SignupInput) =>
      apiFetch('/auth/signup', { method: 'POST', body, schema: meSchema }),
  });

export const useMagicLink = () =>
  useMutation({
    mutationFn: (body: EmailOnlyInput) => apiFetch('/auth/magic-link', { method: 'POST', body }),
  });

export const useForgotPassword = () =>
  useMutation({
    mutationFn: (body: EmailOnlyInput) =>
      apiFetch('/auth/password/forgot', { method: 'POST', body }),
  });

export const useResetPassword = () =>
  useMutation({
    mutationFn: (body: ResetPasswordInput) =>
      apiFetch('/auth/password/reset', { method: 'POST', body }),
  });

export const useVerifyEmail = () =>
  useMutation({
    mutationFn: (body: TokenOnlyInput) => apiFetch('/auth/verify-email', { method: 'POST', body }),
  });
