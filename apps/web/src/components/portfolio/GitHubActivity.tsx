import { githubProfile, site } from '@/lib/site';

const WEEKS = 26;
const SHADES = ['bg-line', 'bg-lime/25', 'bg-lime/55', 'bg-lime'];

/** A decorative pattern, not real contribution data. */
const cells = Array.from({ length: WEEKS * 7 }, (_, i) => SHADES[(i * 7 + (i % 5) * 3) % 4]);

export function GitHubActivity() {
  return (
    <div className="rounded-card border border-line bg-surface p-6 md:col-span-3">
      <div className="flex justify-between gap-4 text-xs text-textMuted">
        <p className="tracking-widest uppercase">On GitHub</p>
        {githubProfile && (
          <a href={githubProfile} className="rounded-input text-textSoft underline">
            @{site.github}
          </a>
        )}
      </div>
      <div
        aria-hidden
        className="mt-4 grid w-max max-w-full grid-flow-col grid-rows-7 gap-1 overflow-hidden"
      >
        {cells.map((shade, i) => (
          <span key={i} className={`size-2.5 rounded-[2px] ${shade}`} />
        ))}
      </div>
      <p className="mt-4 text-sm text-textMuted">Building in public, one commit at a time.</p>
    </div>
  );
}
