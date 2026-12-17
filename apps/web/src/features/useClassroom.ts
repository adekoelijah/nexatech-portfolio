'use client';

import {
  classroomSchema,
  classTokenSchema,
  type Classroom,
  type RaiseHandInput,
  type RecordingInput,
} from '@nexatech/shared';
import { useMutation, useQuery } from '@tanstack/react-query';

import { apiFetch } from '@/lib/api';

/** Keeps the lobby current, so it turns live without a reload. */
export const useClassroomInfo = (initial: Classroom) =>
  useQuery({
    queryKey: ['classroom', initial.id],
    queryFn: () => apiFetch(`/live/sessions/${initial.id}`, { schema: classroomSchema }),
    initialData: initial,
    refetchInterval: 15_000,
  });

export const useJoinClass = (id: string) =>
  useMutation({
    mutationFn: () =>
      apiFetch(`/live/sessions/${id}/token`, { method: 'POST', schema: classTokenSchema }),
  });

/** What can be done from inside the room. Everything is checked again by the server. */
export function useClassActions(id: string) {
  const base = `/live/sessions/${id}`;
  return {
    hand: useMutation({
      mutationFn: (body: RaiseHandInput) => apiFetch(`${base}/hand`, { method: 'POST', body }),
    }),
    lowerHands: useMutation({
      mutationFn: () => apiFetch(`${base}/hands/lower`, { method: 'POST' }),
    }),
    mute: useMutation({
      mutationFn: (userId: string) =>
        apiFetch(`${base}/participants/${userId}/mute`, { method: 'POST' }),
    }),
    remove: useMutation({
      mutationFn: (userId: string) =>
        apiFetch(`${base}/participants/${userId}`, { method: 'DELETE' }),
    }),
    recording: useMutation({
      mutationFn: (body: RecordingInput) => apiFetch(`${base}/recording`, { method: 'POST', body }),
    }),
    end: useMutation({ mutationFn: () => apiFetch(`${base}/end`, { method: 'POST' }) }),
  };
}
