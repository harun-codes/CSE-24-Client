export type DashboardMember = {
  role: "admin" | "student";

  status:
    | "pending"
    | "approved"
    | "rejected"
    | "suspended";
};

export function getDashboardRedirect(
  member: DashboardMember | null,
  pathname: string,
): string | null {
  if (!member) {
    return "/login";
  }

  if (member.status !== "approved") {
    return pathname === "/account"
      ? null
      : "/account";
  }

  const adminPath =
    pathname === "/dashboard/admin" ||
    pathname.startsWith("/dashboard/admin/");

  if (member.role === "admin") {
    return adminPath
      ? null
      : "/dashboard/admin";
  }

  if (member.role !== "student") {
    return "/login";
  }

  const studentPath =
    pathname === "/dashboard" ||
    pathname.startsWith("/dashboard/");

  return studentPath && !adminPath
    ? null
    : "/dashboard";
}