'use client';

import { enrollResultSchema, type EnrollInput, type SubmitAssignmentInput } from '@nexatech/shared';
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

/** The server decides what enrolling means: a free course opens, a paid one holds a seat. */
export const useEnroll = () =>
  useMutation({
    mutationFn: (body: EnrollInput) =>
      apiFetch('/learning/enrollments', { method: 'POST', body, schema: enrollResultSchema }),
  });
