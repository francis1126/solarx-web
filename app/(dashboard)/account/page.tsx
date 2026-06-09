import { redirect } from "next/navigation";
import { auth } from "@/lib/auth/auth";
import prisma from "@/lib/prisma";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { AccountSettings } from "./account-settings";

export default async function AccountPage() {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    redirect("/sign-in");
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { email: true, name: true }
  });

  if (!user) {
    redirect("/sign-in");
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto p-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight font-mono text-primary">Account Settings</h1>
        <p className="text-muted-foreground mt-2">
          Manage your profile, data privacy, and compliance options.
        </p>
      </div>

      <div className="grid gap-6">
        <Card className="border-border bg-card">
          <CardHeader>
            <CardTitle className="text-foreground">Profile Management</CardTitle>
            <CardDescription className="text-muted-foreground">
              Your personal information associated with SolarX.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Name</p>
              <p className="text-lg text-foreground font-mono">{user.name}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Email</p>
              <p className="text-lg text-foreground font-mono">{user.email}</p>
            </div>
          </CardContent>
        </Card>

        <AccountSettings />
      </div>
    </div>
  );
}
