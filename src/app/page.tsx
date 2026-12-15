import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";

/** Root: send signed-in users to their day view, others to login. */
export default async function Home() {
  const user = await getCurrentUser();
  redirect(user ? "/dashboard" : "/login");
}
