import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="mx-auto max-w-xl px-4 py-24 text-center">
      <h1 className="text-4xl font-bold">Page not found</h1>
      <p className="mt-4 text-textMuted">The page you are looking for does not exist.</p>
      <Link href="/" className="mt-6 inline-flex min-h-11 items-center text-lime underline">
        Go home
      </Link>
    </main>
  );
}
