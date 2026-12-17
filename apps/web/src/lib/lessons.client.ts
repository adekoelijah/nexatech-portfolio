/** Calls the browser makes while a learner works through a lesson. */
import {
  completionSchema,
  playbackSchema,
  quizResultSchema,
  type CompletionResult,
  type Playback,
  type QuizResult,
} from '@nexatech/shared';

import { apiFetch } from './api';

export const completeLesson = (slug: string, lessonId: string): Promise<CompletionResult> =>
  apiFetch(`/learning/courses/${slug}/lessons/${lessonId}/complete`, {
    method: 'POST',
    schema: completionSchema,
  });

export const reportWatch = (slug: string, lessonId: string, watchSeconds: number) =>
  apiFetch(`/learning/courses/${slug}/lessons/${lessonId}/progress`, {
    method: 'PUT',
    body: { watchSeconds },
  });

export const saveNote = (lessonId: string, body: string) =>
  apiFetch(`/learning/lessons/${lessonId}/note`, { method: 'PUT', body: { body } });

export const submitQuiz = (lessonId: string, answers: number[]): Promise<QuizResult> =>
  apiFetch(`/learning/lessons/${lessonId}/quiz`, {
    method: 'POST',
    body: { answers },
    schema: quizResultSchema,
  });

export const getPlayback = (lessonId: string): Promise<Playback> =>
  apiFetch(`/learning/lessons/${lessonId}/playback`, { schema: playbackSchema });

export const submitWork = (lessonId: string, repoUrl: string, liveUrl?: string) =>
  apiFetch('/learning/submissions', {
    method: 'POST',
    body: { lessonId, repoUrl, ...(liveUrl && { liveUrl }) },
  });

/** The page to open once a lesson is done: the certificate, the next lesson, or the dashboard. */
export function afterCompletion(slug: string, result: CompletionResult): string {
  if (result.certificate) return `/certificates/${result.certificate}`;
  return result.next ? `/learn/${slug}/${result.next.id}` : '/dashboard';
}
