'use client';

export default function CoursesError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <h1 className="text-3xl font-bold">We could not load the courses</h1>
      <p className="mt-3 text-textMuted">Check your connection and try again.</p>
      <button
        type="button"
        onClick={reset}
        className="mt-6 inline-flex min-h-11 items-center rounded-pill bg-lime px-6 font-semibold text-bg"
      >
        Try again
      </button>
    </div>
  );
}
