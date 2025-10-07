import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { authTables } from "@convex-dev/auth/server";

const applicationTables = {
  // User profiles with roles
  userProfiles: defineTable({
    userId: v.id("users"),
    role: v.union(v.literal("admin"), v.literal("manager"), v.literal("staff")),
    name: v.string(),
    createdAt: v.number(),
  }).index("by_user", ["userId"]),

  // Product categories
  categories: defineTable({
    name: v.string(),
    description: v.optional(v.string()),
    createdAt: v.number(),
    createdBy: v.id("users"),
  }),

  // Suppliers
  suppliers: defineTable({
    name: v.string(),
    contactPerson: v.optional(v.string()),
    email: v.optional(v.string()),
    phone: v.optional(v.string()),
    address: v.optional(v.string()),
    createdAt: v.number(),
    createdBy: v.id("users"),
  }),

  // Warehouse locations
  locations: defineTable({
    name: v.string(),
    description: v.optional(v.string()),
    isActive: v.boolean(),
    createdAt: v.number(),
    createdBy: v.id("users"),
  }),

  // Products
  products: defineTable({
    name: v.string(),
    sku: v.string(),
    barcode: v.optional(v.string()),
    categoryId: v.optional(v.id("categories")),
    supplierId: v.optional(v.id("suppliers")),
    unitPrice: v.number(),
    reorderLevel: v.number(),
    description: v.optional(v.string()),
    unit: v.string(), // e.g., "pieces", "kg", "liters"
    isActive: v.boolean(),
    createdAt: v.number(),
    createdBy: v.id("users"),
    updatedAt: v.number(),
    updatedBy: v.id("users"),
  })
    .index("by_sku", ["sku"])
    .index("by_category", ["categoryId"])
    .index("by_supplier", ["supplierId"])
    .searchIndex("search_products", {
      searchField: "name",
      filterFields: ["categoryId", "supplierId", "isActive"],
    }),

  // Current stock levels
  stockLevels: defineTable({
    productId: v.id("products"),
    locationId: v.optional(v.id("locations")),
    quantity: v.number(),
    reservedQuantity: v.number(), // For future orders/allocations
    lastUpdated: v.number(),
    updatedBy: v.id("users"),
  })
    .index("by_product", ["productId"])
    .index("by_location", ["locationId"])
    .index("by_product_location", ["productId", "locationId"]),

  // Stock movements (transactions)
  stockMovements: defineTable({
    productId: v.id("products"),
    locationId: v.optional(v.id("locations")),
    type: v.union(
      v.literal("inbound"), // Goods received
      v.literal("outbound"), // Goods dispatched
      v.literal("adjustment"), // Manual adjustment
      v.literal("transfer") // Location transfer
    ),
    quantity: v.number(), // Positive for inbound, negative for outbound
    unitPrice: v.optional(v.number()),
    totalValue: v.optional(v.number()),
    reference: v.optional(v.string()), // PO number, invoice, etc.
    notes: v.optional(v.string()),
    reason: v.optional(v.string()), // For adjustments
    fromLocationId: v.optional(v.id("locations")), // For transfers
    toLocationId: v.optional(v.id("locations")), // For transfers
    createdAt: v.number(),
    createdBy: v.id("users"),
  })
    .index("by_product", ["productId"])
    .index("by_type", ["type"])
    .index("by_date", ["createdAt"])
    .index("by_product_date", ["productId", "createdAt"]),

  // Audit trail
  auditLogs: defineTable({
    userId: v.id("users"),
    action: v.string(),
    entityType: v.string(), // "product", "stock", "user", etc.
    entityId: v.string(),
    oldValues: v.optional(v.string()), // JSON string
    newValues: v.optional(v.string()), // JSON string
    timestamp: v.number(),
    ipAddress: v.optional(v.string()),
  })
    .index("by_user", ["userId"])
    .index("by_timestamp", ["timestamp"])
    .index("by_entity", ["entityType", "entityId"]),
};

export default defineSchema({
  ...authTables,
  ...applicationTables,
});
