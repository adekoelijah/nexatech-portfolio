import type { CourseDetailsInput, OutlineInput, StudioCourse } from '@nexatech/shared';
import mongoose, { Types } from 'mongoose';

import { AppError, forbidden } from '../../lib/errors.js';
import { Cohort } from './cohort.model.js';
import { Course } from './course.model.js';
import { Review } from './review.model.js';
import { Track } from './track.model.js';

const KOBO = 100;

export function findInstructorCourses(instructorId: string) {
  return Course.find({ instructorId, status: mongoose.trusted({ $ne: 'ARCHIVED' }) })
    .sort({ updatedAt: -1 })
    .select('slug title status modules')
    .lean();
}

export async function listTracks() {
  const tracks = await Track.find().sort({ order: 1, name: 1 }).lean();
  return tracks.map((track) => ({ id: track._id.toString(), name: track.name }));
}

export async function ratingOf(courseIds: Types.ObjectId[]) {
  const [result] = await Review.aggregate<{ average: number; count: number }>([
    { $match: { courseId: { $in: courseIds } } },
    { $group: { _id: null, average: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);
  return result
    ? { average: Math.round(result.average * 10) / 10, count: result.count }
    : { average: null, count: 0 };
}

/** Only the instructor of a course may see or change it through these functions. */
async function requireOwnCourse(courseId: string, instructorId: string) {
  const course = await Course.findById(courseId);
  if (!course) throw new AppError(404, 'NOT_FOUND', 'Course not found');
  if (course.instructorId.toString() !== instructorId) throw forbidden('This is not your course');
  return course;
}

type OwnCourse = Awaited<ReturnType<typeof requireOwnCourse>>;

function requireEditable(course: OwnCourse): void {
  if (course.status === 'IN_REVIEW') {
    throw new AppError(409, 'CONFLICT', 'Withdraw the course from review before changing it');
  }
  if (course.status === 'ARCHIVED') throw new AppError(409, 'CONFLICT', 'This course is archived');
}

export async function getOwnCourse(
  courseId: string,
  instructorId: string,
): Promise<Omit<StudioCourse, 'learners'>> {
  const course = await requireOwnCourse(courseId, instructorId);
  return {
    id: course._id.toString(),
    slug: course.slug,
    status: course.status,
    title: course.title,
    summary: course.summary,
    description: course.description,
    trackId: course.trackId.toString(),
    level: course.level,
    format: course.format,
    priceNgn: (course.price?.ngn ?? 0) / KOBO,
    modules: [...course.modules]
      .sort((a, b) => a.order - b.order)
      .map((module) => ({
        id: module._id.toString(),
        title: module.title,
        lessons: [...module.lessons]
          .sort((a, b) => a.order - b.order)
          .map((lesson) => ({
            id: lesson._id.toString(),
            title: lesson.title,
            type: lesson.type,
            durationMin: lesson.durationMin ?? 0,
            dueAt: lesson.dueAt?.toISOString() ?? null,
            isFreePreview: lesson.isFreePreview ?? false,
            required: lesson.required ?? true,
          })),
      })),
  };
}

async function requireTrack(trackId: string) {
  const track = await Track.findById(trackId).lean();
  if (!track) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Choose a track', { trackId: 'Choose a track' });
  }
  return track;
}

const slugify = (title: string) =>
  title
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80) || 'course';

async function freeSlug(title: string): Promise<string> {
  const base = slugify(title);
  for (let n = 1; n < 50; n += 1) {
    const slug = n === 1 ? base : `${base}-${n}`;
    if (!(await Course.exists({ slug }))) return slug;
  }
  return `${base}-${Date.now()}`;
}

export async function createCourse(
  instructorId: string,
  { priceNgn, trackId, ...details }: CourseDetailsInput,
): Promise<string> {
  const track = await requireTrack(trackId);
  const course = await Course.create({
    ...details,
    slug: await freeSlug(details.title),
    status: 'DRAFT',
    price: { ngn: priceNgn * KOBO },
    trackId: track._id,
    trackName: track.name,
    instructorId,
  });
  return course._id.toString();
}

export async function updateCourseDetails(
  courseId: string,
  instructorId: string,
  { priceNgn, trackId, ...details }: CourseDetailsInput,
): Promise<void> {
  const course = await requireOwnCourse(courseId, instructorId);
  requireEditable(course);
  // People have bought a published course at its price.
  if (course.status === 'PUBLISHED' && priceNgn * KOBO !== course.price?.ngn) {
    throw new AppError(409, 'CONFLICT', 'The price of a published course cannot be changed', {
      priceNgn: 'The price of a published course cannot be changed',
    });
  }
  const track = await requireTrack(trackId);
  course.set({
    ...details,
    price: { ngn: priceNgn * KOBO, usd: course.price?.usd },
    trackId: track._id,
    trackName: track.name,
  });
  await course.save();
}

/** Replaces the whole outline. The order of the arrays is the teaching order. */
export async function saveOutline(
  courseId: string,
  instructorId: string,
  { modules }: OutlineInput,
): Promise<void> {
  const course = await requireOwnCourse(courseId, instructorId);
  requireEditable(course);

  const modulesById = new Map(course.modules.map((m) => [m._id.toString(), m]));
  const lessonsById = new Map(
    course.modules.flatMap((m) => [...m.lessons]).map((l) => [l._id.toString(), l]),
  );
  const ids = modules.flatMap((m) => [m.id, ...m.lessons.map((l) => l.id)]).filter(Boolean);
  const known = (id: string) => modulesById.has(id) || lessonsById.has(id);
  if (new Set(ids).size !== ids.length || !ids.every((id) => known(id as string))) {
    throw new AppError(400, 'VALIDATION_ERROR', 'The outline is out of date. Reload the page.');
  }
  // Learners' progress points at lessons, so a published course never loses one.
  if (course.status === 'PUBLISHED') {
    const kept = new Set(ids);
    if ([...lessonsById.keys()].some((id) => !kept.has(id))) {
      throw new AppError(409, 'CONFLICT', 'Lessons cannot be removed from a published course');
    }
  }

  course.set(
    'modules',
    modules.map((module, m) => ({
      _id: module.id ?? new Types.ObjectId(),
      title: module.title,
      order: m + 1,
      lessons: module.lessons.map(({ id, dueAt, ...lesson }, l) => ({
        ...lesson,
        _id: id ?? new Types.ObjectId(),
        order: l + 1,
        dueAt: dueAt ?? undefined,
        // Set elsewhere (uploads), so an outline save must not lose it.
        videoId: id ? lessonsById.get(id)?.videoId : undefined,
      })),
    })),
  );
  await course.save();
}

export async function submitForReview(courseId: string, instructorId: string): Promise<void> {
  const course = await requireOwnCourse(courseId, instructorId);
  if (course.status !== 'DRAFT') {
    throw new AppError(409, 'CONFLICT', 'Only a draft can be sent for review');
  }
  if (course.modules.every((module) => module.lessons.length === 0)) {
    throw new AppError(400, 'BAD_REQUEST', 'Add at least one lesson first');
  }
  course.status = 'IN_REVIEW';
  await course.save();
}

export async function withdrawFromReview(courseId: string, instructorId: string): Promise<void> {
  const course = await requireOwnCourse(courseId, instructorId);
  if (course.status !== 'IN_REVIEW') {
    throw new AppError(409, 'CONFLICT', 'This course is not in review');
  }
  course.status = 'DRAFT';
  await course.save();
}

export async function deleteDraft(courseId: string, instructorId: string): Promise<void> {
  const course = await requireOwnCourse(courseId, instructorId);
  if (course.status !== 'DRAFT') {
    throw new AppError(409, 'CONFLICT', 'Only a draft can be deleted');
  }
  await course.deleteOne();
}

/** The cohort a new class belongs to: the current one, or a first one if there is none. */
export async function ensureCohort(courseId: Types.ObjectId, startsAt: Date) {
  const current = await Cohort.findOne({
    courseId,
    status: mongoose.trusted({ $in: ['OPEN', 'RUNNING'] }),
  })
    .sort({ startsAt: -1 })
    .lean();
  if (current) return current._id;
  const created = await Cohort.create({
    courseId,
    startsAt,
    endsAt: new Date(startsAt.getTime() + 84 * 24 * 60 * 60 * 1000),
    capacity: 100,
  });
  return created._id;
}
