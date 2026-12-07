import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/auth";
import AdminShell from "@/components/admin/AdminShell";

export const metadata = { title: "Admin", robots: { index: false, follow: false } };

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const s = await getAdminSession();
  if (!s) redirect("/admin/login");
  return <AdminShell admin={{ name: s.name, role: s.role }}>{children}</AdminShell>;
}
