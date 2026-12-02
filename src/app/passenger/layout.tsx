import { CabinetShell, type NavItem } from "@/components/cabinet-shell";
import { requirePageRole } from "@/lib/auth";

const items: NavItem[] = [
  { href: "/passenger", label: "Замовлення" },
  { href: "/passenger/orders", label: "Мої поїздки" },
  { href: "/passenger/profile", label: "Профіль" },
];

export default async function PassengerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requirePageRole("passenger");

  return (
    <CabinetShell title="Кабінет пасажира" userName={user.name ?? ""} items={items}>
      {children}
    </CabinetShell>
  );
}
