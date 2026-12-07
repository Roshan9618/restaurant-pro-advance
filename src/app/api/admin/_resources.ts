import { Model } from "mongoose";
import { Coupon, ContactMessage, FoodAddon, MenuCategory, MenuItem, Review, Table } from "@/models";

export type ResourceConfig = {
  model: Model<any>;
  fields: string[]; // whitelist of writable fields (mass-assignment protection)
  searchFields: string[];
  sort: Record<string, 1 | -1>;
  slugFrom?: string;
  noCreate?: boolean;
  populate?: string;
  readRole?: "staff" | "manager";
};

export const RESOURCES: Record<string, ResourceConfig> = {
  categories: { model: MenuCategory, fields: ["name", "description", "imageUrl", "sortOrder", "active"], searchFields: ["name"], sort: { sortOrder: 1 }, slugFrom: "name" },
  items: {
    model: MenuItem,
    fields: ["name", "description", "category", "imageUrl", "imagePublicId", "isVeg", "basePrice", "portions", "addons", "customizations", "available", "featured", "popular", "isNewArrival", "spiceLevel", "tags"],
    searchFields: ["name", "description"],
    sort: { createdAt: -1 },
    slugFrom: "name",
    populate: "category",
  },
  addons: { model: FoodAddon, fields: ["name", "price", "isVeg", "available"], searchFields: ["name"], sort: { name: 1 } },
  coupons: { model: Coupon, fields: ["code", "description", "type", "value", "maxDiscount", "minOrder", "startsAt", "expiresAt", "usageLimit", "perCustomerLimit", "showOnSite", "active"], searchFields: ["code", "description"], sort: { createdAt: -1 } },
  tables: { model: Table, fields: ["name", "capacity", "active"], searchFields: ["name"], sort: { capacity: 1 } },
  reviews: { model: Review, fields: ["approved", "name", "rating", "comment"], searchFields: ["name", "comment"], sort: { createdAt: -1 } },
  messages: { model: ContactMessage, fields: ["read"], searchFields: ["name", "email", "message", "subject"], sort: { createdAt: -1 }, noCreate: true },
};
