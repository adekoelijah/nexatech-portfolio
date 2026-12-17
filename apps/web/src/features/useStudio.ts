'use client';

import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import type { z } from 'zod';

import { apiFetch } from '@/lib/api';

interface Action<T> {
  path: string;
  method: 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  schema?: z.ZodType<T>;
}

/** A change in the instructor workspace; the server-rendered page is reloaded after it. */
export function useStudioAction<T = null>() {
  const router = useRouter();
  return useMutation({
    mutationFn: ({ path, ...options }: Action<T>) => apiFetch<T>(`/instructor${path}`, options),
    onSuccess: () => router.refresh(),
  });
}
