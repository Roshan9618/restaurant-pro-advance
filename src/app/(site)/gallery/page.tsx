import type { Metadata } from "next";
import { getGallery } from "@/lib/data";
import GalleryGrid from "@/components/site/GalleryGrid";

export const metadata: Metadata = { title: "Gallery" };

export default async function Gallery() {
  const items = await getGallery();
  return (
    <div className="container-x py-12">
      <h1 className="h-display text-4xl font-bold">Gallery</h1>
      <p className="muted mt-2">Food, interiors, events and special occasions.</p>
      <GalleryGrid items={items} />
    </div>
  );
}
