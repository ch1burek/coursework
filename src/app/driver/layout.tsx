import { AppShell } from "@/components/app-shell";
import { requirePageRole } from "@/lib/auth";

export default async function DriverLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requirePageRole("driver");

  return (
    <AppShell
      role="driver"
      user={{ name: user.name ?? null, email: user.email ?? null }}
    >
      {children}
    </AppShell>
  );
}
