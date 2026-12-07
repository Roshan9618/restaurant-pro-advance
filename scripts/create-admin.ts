/** npm run create-admin  – creates (or resets the password of) an admin using ADMIN_EMAIL / ADMIN_PASSWORD / ADMIN_NAME from .env.local */
import "./load-env";

import { connectDB } from "../src/lib/db";
import { hashPassword } from "../src/lib/auth";
import { Admin } from "../src/models";

async function main() {
  const email = (process.env.ADMIN_EMAIL || "").toLowerCase().trim();
  const password = process.env.ADMIN_PASSWORD || "";
  const role = (process.env.ADMIN_ROLE as "owner" | "manager" | "staff") || "owner";
  if (!email || password.length < 10) throw new Error("Set ADMIN_EMAIL and an ADMIN_PASSWORD of at least 10 characters in .env.local");
  await connectDB();
  const passwordHash = await hashPassword(password);
  const existing = await Admin.findOne({ email });
  if (existing) { existing.passwordHash = passwordHash; existing.active = true; existing.role = role; await existing.save(); console.log(`✓ Updated admin ${email} (${role})`); }
  else { await Admin.create({ name: process.env.ADMIN_NAME || "Restaurant Owner", email, passwordHash, role }); console.log(`✓ Created admin ${email} (${role})`); }
  console.log("  Remove ADMIN_PASSWORD from your env files after setup.");
  process.exit(0);
}
main().catch((e) => { console.error("✗", e.message); process.exit(1); });
