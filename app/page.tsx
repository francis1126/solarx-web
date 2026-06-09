import { auth } from "@/lib/auth/auth";
import { redirect } from "next/navigation";

/**
 * Redirects users to the appropriate route based on authentication state.
 *
 * If an authenticated user is present, redirects to `/workspace`; otherwise redirects to `/sign-in`.
 */
export default async function Home() {
  const session = await auth();

  if (session?.user?.id) {
    redirect("/workspace");
  } else {
    redirect("/sign-in");
  }
}
