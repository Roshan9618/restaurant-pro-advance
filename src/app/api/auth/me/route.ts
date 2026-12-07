import { NextRequest, NextResponse } from "next/server";
import { getCustomerSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { Customer } from "@/models";

export async function GET(req: NextRequest) {
  const s = await getCustomerSession(req);
  if (!s) return NextResponse.json({ ok: true, customer: null });
  await connectDB();
  const c = await Customer.findById(s.sub).select("name email phone").lean();
  return NextResponse.json({ ok: true, customer: c ? { id: String(c._id), name: c.name, email: c.email, phone: c.phone } : null });
}
