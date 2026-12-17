'use client';

import { teachApplicationStatusSchema, type TeachApplicationInput } from '@nexatech/shared';
import { useMutation } from '@tanstack/react-query';

import { apiFetch } from '@/lib/api';

export const useApplyToTeach = () =>
  useMutation({
    mutationFn: (body: TeachApplicationInput) =>
      apiFetch('/instructors/applications', {
        method: 'POST',
        body,
        schema: teachApplicationStatusSchema,
      }),
  });
