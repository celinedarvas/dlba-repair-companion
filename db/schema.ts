import {integer, sqliteTable, text} from "drizzle-orm/sqlite-core";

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
