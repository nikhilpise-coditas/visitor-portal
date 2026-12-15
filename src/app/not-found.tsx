import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 p-6 text-center">
      <p className="font-heading text-6xl font-extrabold text-violet">404</p>
      <p className="text-lg">This page does not exist.</p>
      <Link href="/dashboard" className="btn-primary">
        Go to Day View
      </Link>
    </div>
  );
}
