import { AppShell } from "@/components/app-shell";
import { requirePageRole } from "@/lib/auth";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requirePageRole("admin");

  return (
    <AppShell
      role="admin"
      user={{ name: user.name ?? null, email: user.email ?? null }}
    >
      {children}
    </AppShell>
  );
}
