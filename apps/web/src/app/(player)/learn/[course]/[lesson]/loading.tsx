/** Shaped like the lesson page: top bar, 16:9 stage, tab row, and the outline. */
export default function Loading() {
  return (
    <div role="status" aria-label="Loading the lesson" className="min-h-dvh">
      <div className="flex items-center gap-4 border-b border-line px-6 py-3">
        <div className="size-11 rounded-full bg-surface3" />
        <div className="space-y-2">
          <div className="h-3 w-56 rounded bg-surface3" />
          <div className="h-4 w-40 rounded bg-surface3" />
        </div>
      </div>
      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-6 px-4 py-6 sm:px-6">
          <div className="aspect-video rounded-panel bg-surface" />
          <div className="h-11 w-80 rounded bg-surface3" />
          <div className="h-24 max-w-[70ch] rounded-card bg-surface" />
        </div>
        <div className="space-y-3 border-line px-5 py-6 lg:border-l">
          <div className="h-6 w-40 rounded bg-surface3" />
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="h-11 rounded-input bg-surface" />
          ))}
        </div>
      </div>
    </div>
  );
}
