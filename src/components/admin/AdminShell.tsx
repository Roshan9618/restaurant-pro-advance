"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Bell, CalendarDays, ClipboardList, Database, FileBarChart, Globe, Image as Img, LayoutDashboard, LogOut, Mail, Megaphone, Menu as MenuIcon, MessageSquareQuote, Settings, ShoppingBag, Star, Tag, Users, UtensilsCrossed, X, LineChart } from "lucide-react";
import { api, dt } from "@/lib/client/admin";

type Role = "owner" | "manager" | "staff";
const RANK = { staff: 1, manager: 2, owner: 3 } as const;

const NAV: { href: string; label: string; icon: any; min: Role }[] = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, min: "staff" },
  { href: "/admin/orders", label: "Orders", icon: ShoppingBag, min: "staff" },
  { href: "/admin/menu", label: "Food Menu", icon: UtensilsCrossed, min: "manager" },
  { href: "/admin/reservations", label: "Reservations", icon: CalendarDays, min: "staff" },
  { href: "/admin/customers", label: "Customers", icon: Users, min: "manager" },
  { href: "/admin/coupons", label: "Coupons", icon: Tag, min: "manager" },
  { href: "/admin/reviews", label: "Reviews", icon: Star, min: "staff" },
  { href: "/admin/messages", label: "Messages", icon: Mail, min: "staff" },
  { href: "/admin/analytics", label: "Analytics", icon: LineChart, min: "manager" },
  { href: "/admin/reports", label: "Reports", icon: FileBarChart, min: "manager" },
  { href: "/admin/cms", label: "Website CMS", icon: Globe, min: "manager" },
  { href: "/admin/gallery", label: "Gallery & Media", icon: Img, min: "manager" },
  { href: "/admin/pixel", label: "Meta Pixel", icon: Megaphone, min: "manager" },
  { href: "/admin/storage", label: "Storage", icon: Database, min: "manager" },
  { href: "/admin/settings", label: "Settings", icon: Settings, min: "manager" },
];

export default function AdminShell({ admin, children }: { admin: { name: string; role: Role }; children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [bell, setBell] = useState(false);
  const [unread, setUnread] = useState(0);
  const [pending, setPending] = useState(0);
  const [items, setItems] = useState<any[]>([]);
  const [toast, setToast] = useState<any | null>(null);
  const since = useRef<string | null>(null);

  useEffect(() => setOpen(false), [path]);

  // Efficient polling (Vercel-compatible). Pauses while the tab is hidden.
  const poll = useCallback(async () => {
    if (document.visibilityState !== "visible") return;
    const r = await api<any>(`/api/admin/notifications${since.current ? `?since=${encodeURIComponent(since.current)}` : ""}`);
    if (!r.ok) return;
    setUnread(r.unread); setPending(r.pendingOrders);
    if (since.current && r.items.length) {
      const fresh = r.items.filter((n: any) => n.type === "order" || n.type === "reservation");
      if (fresh.length) {
        setToast(fresh[0]);
        try { const a = new AudioContext(); const o = a.createOscillator(); o.connect(a.destination); o.frequency.value = 880; o.start(); o.stop(a.currentTime + 0.18); } catch {}
        router.refresh();
        window.dispatchEvent(new CustomEvent("rp-admin-new", { detail: fresh[0] }));
        setTimeout(() => setToast(null), 8000);
      }
      setItems((p) => [...r.items, ...p].slice(0, 30));
    } else if (!since.current) setItems(r.items);
    since.current = r.now;
  }, [router]);

  useEffect(() => { poll(); const t = setInterval(poll, 12000); return () => clearInterval(t); }, [poll]);

  const logout = async () => { await api("/api/admin/auth/logout", { method: "POST" }); window.location.href = "/admin/login"; };
  const nav = NAV.filter((n) => RANK[admin.role] >= RANK[n.min]);
  const active = (h: string) => (h === "/admin" ? path === h : path.startsWith(h));

  const Side = (
    <nav aria-label="Admin" className="flex h-full flex-col">
      <div className="px-5 py-5 text-lg font-bold"><ClipboardList className="mr-2 inline h-5 w-5 text-brand-500" />Restaurant Admin</div>
      <ul className="flex-1 space-y-0.5 overflow-y-auto px-3 pb-4">
        {nav.map((n) => (
          <li key={n.href}><Link href={n.href} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium ${active(n.href) ? "bg-brand-500 text-white" : "hover:bg-brand-50"}`}>
            <n.icon className="h-4 w-4" />{n.label}
            {n.href === "/admin/orders" && pending > 0 && <span className="ml-auto rounded-full bg-red-500 px-2 text-xs font-bold text-white">{pending}</span>}
          </Link></li>
        ))}
      </ul>
      <div className="border-t border-[rgb(var(--line))] p-4 text-sm"><p className="font-semibold">{admin.name}</p><p className="muted text-xs capitalize">{admin.role}</p>
        <div className="mt-3 flex gap-2"><Link href="/" target="_blank" className="btn-ghost btn-sm flex-1">View site</Link><button onClick={logout} className="btn-ghost btn-sm" aria-label="Log out"><LogOut className="h-4 w-4" /></button></div></div>
    </nav>
  );

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[250px_1fr]">
      <aside className="sticky top-0 hidden h-screen border-r border-[rgb(var(--line))] bg-[rgb(var(--surface))] lg:block">{Side}</aside>
      {open && <div className="fixed inset-0 z-50 bg-black/50 lg:hidden" onClick={() => setOpen(false)}><aside className="h-full w-72 bg-[rgb(var(--surface))]" onClick={(e) => e.stopPropagation()}>{Side}</aside></div>}
      <div className="min-w-0">
        <header className="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-[rgb(var(--line))] bg-[rgb(var(--bg))]/90 px-4 backdrop-blur">
          <button className="rounded-lg p-2 lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu"><MenuIcon className="h-5 w-5" /></button>
          <span className="muted hidden text-sm lg:block">{pending > 0 ? `${pending} order${pending > 1 ? "s" : ""} waiting for confirmation` : "All caught up"}</span>
          <div className="relative">
            <button onClick={() => { setBell(!bell); if (!bell && unread) api("/api/admin/notifications", { method: "POST", body: { markAllRead: true } }).then(() => setUnread(0)); }} className="relative rounded-full p-2 hover:bg-brand-50" aria-label={`Notifications, ${unread} unread`}>
              <Bell className="h-5 w-5" />{unread > 0 && <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">{unread}</span>}
            </button>
            {bell && (
              <div className="card absolute right-0 mt-2 max-h-96 w-80 overflow-y-auto p-2 shadow-xl">
                {!items.length && <p className="muted p-4 text-center text-sm">No notifications</p>}
                {items.map((n) => <Link key={n._id} href={n.link || "/admin"} onClick={() => setBell(false)} className="block rounded-lg p-3 text-sm hover:bg-brand-50"><p className="font-semibold">{n.title}</p><p className="muted text-xs">{n.body}</p><p className="muted mt-0.5 text-[11px]">{dt(n.createdAt)}</p></Link>)}
              </div>
            )}
          </div>
        </header>
        <main className="p-4 sm:p-6">{children}</main>
      </div>
      {toast && (
        <div role="alert" className="fixed right-4 top-16 z-[80] w-72 rounded-2xl bg-brand-500 p-4 text-white shadow-xl">
          <button className="absolute right-2 top-2" onClick={() => setToast(null)} aria-label="Dismiss"><X className="h-4 w-4" /></button>
          <p className="font-bold">🔔 {toast.title}</p><p className="mt-1 text-sm opacity-90">{toast.body}</p>
          <Link href={toast.link || "/admin/orders"} className="mt-2 inline-block text-sm font-semibold underline">Open</Link>
        </div>
      )}
    </div>
  );
}
