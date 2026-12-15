import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth/LoginForm";
import { getCurrentUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Sign in" };
export const dynamic = "force-dynamic";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ expired?: string }> }) {
  if (await getCurrentUser()) redirect("/dashboard");
  const { expired } = await searchParams;
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <section className="bg-brand-gradient hidden flex-col justify-between p-12 text-white lg:flex">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="https://coditas-brand-assets.web.app/logos/lite.png" alt="Coditas" className="h-10 w-fit" />
        <div>
          <h1 className="text-5xl font-extrabold leading-tight">Interview Visitor Portal</h1>
          <p className="mt-4 max-w-md text-lg text-white/85">
            Schedule candidates, verify photo ID at the gate and keep an accurate record of every check-in and check-out.
          </p>
        </div>
        <p className="text-sm text-white/70">People First · Quality Coding · Ownership · User Perspective</p>
      </section>
      <section className="flex items-center justify-center p-6">
        <div className="w-full max-w-sm">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="https://coditas-brand-assets.web.app/logos/dark.png" alt="Coditas" className="mb-8 h-9 lg:hidden" />
          <h2 className="text-3xl font-bold">Sign in</h2>
          <p className="mt-1 mb-6 text-sm text-grey1">Use the username and password given by your administrator.</p>
          {expired && <p className="alert-warning mb-4">Your session expired. Please sign in again.</p>}
          <LoginForm />
        </div>
      </section>
    </div>
  );
}
