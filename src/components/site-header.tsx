import { getCurrentUser } from "@/lib/auth";

import {
  SiteHeaderClient,
  type HeaderRole,
  type HeaderUser,
} from "./site-header-client";

function isHeaderRole(value: string | undefined): value is HeaderRole {
  return value === "passenger" || value === "driver" || value === "admin";
}

export async function SiteHeader() {
  const user = await getCurrentUser();

  let headerUser: HeaderUser | null = null;

  if (user && isHeaderRole(user.role)) {
    headerUser = {
      name: user.name ?? "",
      role: user.role,
    };
  }

  return <SiteHeaderClient user={headerUser} />;
}
