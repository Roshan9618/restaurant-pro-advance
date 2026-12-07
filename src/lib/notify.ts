import { Notification } from "@/models";

export async function notifyAdmin(n: { type: string; title: string; body?: string; link?: string; refId?: string; isDemo?: boolean }) {
  try {
    await Notification.create(n);
  } catch (e) {
    console.error("notify failed", e);
  }
}
