import { adminRoute, ok, fail } from "@/lib/api";
import { cld, cloudinaryConfigured, folder } from "@/lib/cloudinary";

/**
 * Returns a short-lived signature so the browser can upload DIRECTLY to Cloudinary.
 * (Vercel serverless functions reject request bodies > 4.5 MB, so files must not pass through our API.)
 * The API secret never leaves the server.
 */
export const POST = adminRoute("manager", async () => {
  if (!cloudinaryConfigured()) return fail("Cloudinary is not configured. Add the CLOUDINARY_* variables.", 503);
  const timestamp = Math.round(Date.now() / 1000);
  const params = { timestamp, folder: folder() };
  const signature = cld().utils.api_sign_request(params, process.env.CLOUDINARY_API_SECRET!);
  return ok({ signature, timestamp, folder: params.folder, apiKey: process.env.CLOUDINARY_API_KEY, cloudName: process.env.CLOUDINARY_CLOUD_NAME });
});
