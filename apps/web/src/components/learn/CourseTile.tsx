export function CourseTile({ title }: { title: string }) {
  return (
    <span
      aria-hidden
      className="flex size-16 shrink-0 items-center justify-center rounded-input bg-coverLime font-display text-2xl font-bold text-lime"
    >
      {title.includes('React') ? 'R' : title.charAt(0)}
    </span>
  );
}
