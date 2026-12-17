import { bigint, boolean, integer, jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core";

export const products = pgTable("products", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  category: text("category").notNull(),
  categoryLabel: text("category_label").notNull(),
  image: text("image").notNull(),
  price: integer("price").notNull(),
  oldPrice: integer("old_price").notNull(),
  rating: text("rating").notNull(),
  reviews: integer("reviews").notNull(),
  description: text("description").notNull(),
  position: integer("position").notNull(),
  stock: integer("stock").notNull().default(0),
  availability: text("availability").notNull().default("out_of_stock"),
  visible: boolean("visible").notNull().default(true),
});

export type OrderItem = {
  productId: string;
  title: string;
  quantity: number;
  unitPrice: number;
};

export const orders = pgTable("orders", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  orderNumber: text("order_number").notNull().unique(),
  customerName: text("customer_name").notNull(),
  phone: text("phone").notNull(),
  address: text("address").notNull(),
  items: jsonb("items").$type<OrderItem[]>().notNull(),
  total: bigint("total", { mode: "number" }).notNull(),
  status: text("status").notNull().default("در انتظار بررسی"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const subscribers = pgTable("subscribers", {
  email: text("email").primaryKey(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const adminSessions = pgTable("admin_sessions", {
  tokenHash: text("token_hash").primaryKey(),
  credentialVersion: text("credential_version").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
});

export const adminLoginGuard = pgTable("admin_login_guard", {
  id: text("id").primaryKey(),
  attempts: integer("attempts").notNull().default(0),
  lockedUntil: timestamp("locked_until", { withTimezone: true }),
});
