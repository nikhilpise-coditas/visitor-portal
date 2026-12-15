"use client";

/** Friendly fallback for unexpected errors in any page. */
export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 p-6 text-center">
      <p className="font-heading text-3xl font-bold">Something went wrong</p>
      <p className="text-grey1">Please try again. If it keeps happening, contact the Super Admin.</p>
      <button onClick={reset} className="btn-primary">
        Try again
      </button>
    </div>
  );
}
