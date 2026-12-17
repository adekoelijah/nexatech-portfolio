export default function Loading() {
  return (
    <div
      aria-hidden
      className="mx-auto grid max-w-[1240px] gap-10 px-5 py-16 lg:grid-cols-[5fr_6fr]"
    >
      <div className="space-y-4">
        <div className="h-4 w-32 rounded-pill bg-surface3" />
        <div className="h-32 w-full max-w-lg rounded-card bg-surface3" />
        <div className="h-20 w-full max-w-md rounded-card bg-surface3" />
      </div>
      <div className="h-[28rem] rounded-panel bg-surface" />
    </div>
  );
}
