import { v2 as cloudinary } from "cloudinary";

export const cloudinaryConfigured = () =>
  !!(process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET);

export function cld() {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
  return cloudinary;
}

export const folder = () => process.env.CLOUDINARY_FOLDER || "restaurant-pro";

export function uploadBuffer(buffer: Buffer, opts: { folder?: string; resourceType?: "image" | "video" | "raw" | "auto" } = {}) {
  const c = cld();
  return new Promise<any>((resolve, reject) => {
    const stream = c.uploader.upload_stream(
      { folder: opts.folder ?? folder(), resource_type: opts.resourceType ?? "auto", overwrite: false },
      (err, res) => (err ? reject(err) : resolve(res))
    );
    stream.end(buffer);
  });
}
