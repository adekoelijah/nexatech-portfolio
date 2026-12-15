export default function Loading() {
  return (
    <div role="status" aria-label="Loading" className="mx-auto max-w-6xl animate-pulse px-4 py-16">
      <div className="h-6 w-56 rounded-pill bg-surface" />
      <div className="mt-6 h-16 w-full max-w-xl rounded-card bg-surface" />
      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-64 rounded-card bg-surface" />
        ))}
      </div>
    </div>
  );
}
