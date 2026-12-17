export default function Loading() {
  return (
    <div role="status" aria-label="Loading">
      <div className="h-9 w-72 rounded-input bg-surface3" />
      <div className="mt-8 h-32 rounded-panel bg-surface" />
      <div className="mt-8 grid gap-4 md:grid-cols-2">
        <div className="h-32 rounded-card bg-surface" />
        <div className="h-32 rounded-card bg-surface" />
      </div>
    </div>
  );
}
