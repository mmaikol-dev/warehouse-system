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

export const getCategories = query({
  args: {},
  handler: async (ctx) => {
    await requireAuth(ctx);
    return await ctx.db.query("categories").collect();
  },
});

export const createCategory = mutation({
  args: {
    name: v.string(),
    description: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { userId } = await requirePermission(ctx, ["admin", "manager"]);

    return await ctx.db.insert("categories", {
      ...args,
      createdAt: Date.now(),
      createdBy: userId,
    });
  },
});

export const updateCategory = mutation({
  args: {
    categoryId: v.id("categories"),
    name: v.optional(v.string()),
    description: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await requirePermission(ctx, ["admin", "manager"]);

    const { categoryId, ...updates } = args;
    return await ctx.db.patch(categoryId, updates);
  },
});

export const deleteCategory = mutation({
  args: { categoryId: v.id("categories") },
  handler: async (ctx, args) => {
    await requirePermission(ctx, ["admin"]);

    // Check if category is used by any products
    const products = await ctx.db
      .query("products")
      .withIndex("by_category", (q: any) => q.eq("categoryId", args.categoryId))
      .first();

    if (products) {
      throw new Error("Cannot delete category that is used by products");
    }

    await ctx.db.delete(args.categoryId);
  },
});
