import { publicRoute, json, ok } from "@/lib/api";
import { contactSchema } from "@/lib/validators";
import { ContactMessage, AnalyticsEvent } from "@/models";
import { demoScope } from "@/lib/scope";
import { notifyAdmin } from "@/lib/notify";

export const POST = publicRoute({ name: "contact", limit: 4, windowSec: 900 }, async (req) => {
  const b = contactSchema.parse(await json(req));
  if (b.website) return ok({});
  const { demo } = await demoScope();
  const m = await ContactMessage.create({ name: b.name, email: b.email || undefined, phone: b.phone || undefined, subject: b.subject, message: b.message, isDemo: demo });
  await AnalyticsEvent.create({ type: "contact_submit", path: "/contact", isDemo: demo });
  await notifyAdmin({ type: "contact", title: "New contact message", body: b.subject || b.message.slice(0, 80), link: "/admin/messages", refId: String(m._id), isDemo: demo });
  return ok({ message: "Thanks, we'll get back to you soon." });
});
