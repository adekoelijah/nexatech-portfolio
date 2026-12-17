'use client';

import type { EnrollFreeInput, SubmitAssignmentInput } from '@nexatech/shared';
import { useMutation } from '@tanstack/react-query';

import { apiFetch } from '@/lib/api';

export const useSubmitAssignment = () =>
  useMutation({
    mutationFn: (body: SubmitAssignmentInput) =>
      apiFetch('/learning/submissions', { method: 'POST', body }),
  });

export const useReadNotifications = () =>
  useMutation({
    mutationFn: () => apiFetch('/learning/notifications/read', { method: 'POST' }),
  });

export const useEnrollFree = () =>
  useMutation({
    mutationFn: (body: EnrollFreeInput) =>
      apiFetch('/learning/enrollments', { method: 'POST', body }),
  });
