import { v } from "convex/values";
import { query, mutation } from "./_generated/server";
import { getAuthUserId } from "@convex-dev/auth/server";

async function requireAuth(ctx: any) {
  const userId = await getAuthUserId(ctx);
  if (!userId) throw new Error("Not authenticated");
  
  const profile = await ctx.db
    .query("userProfiles")
    .withIndex("by_user", (q: any) => q.eq("userId", userId))
    .first();
  
  if (!profile) throw new Error("User profile not found");
  
  return { userId, profile };
}

async function requirePermission(ctx: any, requiredRoles: string[]) {
  const { userId, profile } = await requireAuth(ctx);
  
  if (!requiredRoles.includes(profile.role)) {
    throw new Error("Insufficient permissions");
  }
  
  return { userId, profile };
}

export const getSuppliers = query({
  args: {},
  handler: async (ctx) => {
    await requireAuth(ctx);
    return await ctx.db.query("suppliers").collect();
  },
});

export const createSupplier = mutation({
  args: {
    name: v.string(),
    contactPerson: v.optional(v.string()),
    email: v.optional(v.string()),
    phone: v.optional(v.string()),
    address: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { userId } = await requirePermission(ctx, ["admin", "manager"]);

    return await ctx.db.insert("suppliers", {
      ...args,
      createdAt: Date.now(),
      createdBy: userId,
    });
  },
});

export const updateSupplier = mutation({
  args: {
    supplierId: v.id("suppliers"),
    name: v.optional(v.string()),
    contactPerson: v.optional(v.string()),
    email: v.optional(v.string()),
    phone: v.optional(v.string()),
    address: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await requirePermission(ctx, ["admin", "manager"]);

    const { supplierId, ...updates } = args;
    return await ctx.db.patch(supplierId, updates);
  },
});

export const deleteSupplier = mutation({
  args: { supplierId: v.id("suppliers") },
  handler: async (ctx, args) => {
    await requirePermission(ctx, ["admin"]);

    // Check if supplier is used by any products
    const products = await ctx.db
      .query("products")
      .withIndex("by_supplier", (q: any) => q.eq("supplierId", args.supplierId))
      .first();

    if (products) {
      throw new Error("Cannot delete supplier that is used by products");
    }

    await ctx.db.delete(args.supplierId);
  },
});
