import { DashboardShell } from "@/components/layout/dashboard-shell";
import { EmergencyStow } from "@/components/layout/emergency-stow";
import { auth } from "@/lib/auth/auth";
import { redirect } from "next/navigation";

/**
 * Provides the dashboard layout, wrapping route content in a shared shell and including a globally accessible emergency component.
 *
 * @param children - The route-specific content to render inside the dashboard shell.
 * @returns A React element with `children` placed inside `DashboardShell` alongside an `EmergencyStow` component.
 */
export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/sign-in");
  }

  const user = { name: session.user.name ?? "User", email: session.user.email ?? "" };

  return (
    <DashboardShell user={user}>
      {children}
      {/* Emergency Stow is globally accessible within all dashboard routes */}
      <EmergencyStow />
    </DashboardShell>
  );
}
