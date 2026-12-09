import { AppShell } from "@/components/app-shell";
import { requirePageRole } from "@/lib/auth";

export default async function PassengerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requirePageRole("passenger");

  return (
    <AppShell
      role="passenger"
      user={{ name: user.name ?? null, email: user.email ?? null }}
    >
      {children}
    </AppShell>
  );
}
