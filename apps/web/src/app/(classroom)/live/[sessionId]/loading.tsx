export default function Loading() {
  return (
    <div
      role="status"
      aria-label="Loading the classroom"
      className="mx-auto grid min-h-dvh max-w-[1108px] content-center gap-8 px-5 lg:grid-cols-[640px_1fr] lg:gap-12"
    >
      <div className="aspect-[8/5] animate-pulse rounded-panel bg-surface" />
      <div className="space-y-4 self-center">
        <div className="h-6 w-32 animate-pulse rounded-pill bg-surface3" />
        <div className="h-10 animate-pulse rounded-input bg-surface3" />
        <div className="h-14 animate-pulse rounded-pill bg-surface3" />
      </div>
    </div>
  );
}
