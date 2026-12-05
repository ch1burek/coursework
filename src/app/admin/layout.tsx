import { CabinetShell, type NavItem } from "@/components/cabinet-shell";
import { requirePageRole } from "@/lib/auth";

const items: NavItem[] = [
  { href: "/admin", label: "Дашборд" },
  { href: "/admin/cities", label: "Міста" },
  { href: "/admin/drivers", label: "Водії" },
  { href: "/admin/tariffs", label: "Тарифи" },
  { href: "/admin/orders", label: "Замовлення" },
];

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requirePageRole("admin");

  return (
    <CabinetShell title="Адмін-панель" userName={user.name ?? ""} items={items}>
      {children}
    </CabinetShell>
  );
}
