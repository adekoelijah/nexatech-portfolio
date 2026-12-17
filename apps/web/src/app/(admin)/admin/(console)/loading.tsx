export default function Loading() {
  return (
    <div role="status" aria-label="Loading">
      <div className="h-10 w-48 animate-pulse rounded-input bg-surface3" />
      <div className="mt-6 grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((n) => (
          <div key={n} className="h-36 animate-pulse rounded-card bg-surface" />
        ))}
      </div>
      <div className="mt-6 h-80 animate-pulse rounded-card bg-surface" />
    </div>
  );
}
