import {integer, primaryKey, sqliteTable, text} from "drizzle-orm/sqlite-core";

export const contractorListings = sqliteTable("contractor_listings", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  trade: text("trade").notNull(),
  phone: text("phone").notNull(),
  website: text("website").notNull(),
  area: text("area").notNull(),
  address: text("address").notNull(),
  created: integer("created").notNull(),
});

// Only AES-GCM ciphertext is persisted here; the wrapping key is a hosting secret.
export const aiCredentials = sqliteTable("ai_credentials", {
  id: text("id").primaryKey(),
  ciphertext: text("ciphertext").notNull(),
  iv: text("iv").notNull(),
  updatedAt: text("updated_at").notNull(),
});

// Repair contents are grouped by account and stable repair ID across all stages.
export const repairRecords = sqliteTable("repair_records", {
  ownerId: text("owner_id").notNull(),
  id: text("id").notNull(),
  name: text("name").notNull(),
  trade: text("trade").notNull(),
  notes: text("notes").notNull(),
  message: text("message").notNull(),
  photoIds: text("photo_ids").notNull(),
  versions: text("versions").notNull(),
  updated: text("updated").notNull(),
}, table => [primaryKey({columns:[table.ownerId,table.id]})]);

export const ownerPlans = sqliteTable("owner_plans", {ownerId:text("owner_id").primaryKey(),plan:text("plan").notNull(),updated:text("updated").notNull()});
