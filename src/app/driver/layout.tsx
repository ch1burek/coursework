import { CabinetShell, type NavItem } from "@/components/cabinet-shell";
import { requirePageRole } from "@/lib/auth";

const items: NavItem[] = [
  { href: "/driver", label: "Поточна поїздка" },
  { href: "/driver/earnings", label: "Заробіток" },
];

export default async function DriverLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requirePageRole("driver");

  return (
    <CabinetShell title="Кабінет водія" userName={user.name ?? ""} items={items}>
      {children}
    </CabinetShell>
  );
}
