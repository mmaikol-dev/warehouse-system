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

export const getLocations = query({
  args: { includeInactive: v.optional(v.boolean()) },
  handler: async (ctx, args) => {
    await requireAuth(ctx);
    
    const locations = await ctx.db.query("locations").collect();
    
    if (!args.includeInactive) {
      return locations.filter(location => location.isActive);
    }
    
    return locations;
  },
});

export const createLocation = mutation({
  args: {
    name: v.string(),
    description: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { userId } = await requirePermission(ctx, ["admin", "manager"]);

    return await ctx.db.insert("locations", {
      ...args,
      isActive: true,
      createdAt: Date.now(),
      createdBy: userId,
    });
  },
});

export const updateLocation = mutation({
  args: {
    locationId: v.id("locations"),
    name: v.optional(v.string()),
    description: v.optional(v.string()),
    isActive: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    await requirePermission(ctx, ["admin", "manager"]);

    const { locationId, ...updates } = args;
    return await ctx.db.patch(locationId, updates);
  },
});

export const deleteLocation = mutation({
  args: { locationId: v.id("locations") },
  handler: async (ctx, args) => {
    await requirePermission(ctx, ["admin"]);

    // Check if location has stock
    const stockLevels = await ctx.db
      .query("stockLevels")
      .withIndex("by_location", (q: any) => q.eq("locationId", args.locationId))
      .first();

    if (stockLevels) {
      throw new Error("Cannot delete location that has stock. Move stock first or deactivate location.");
    }

    await ctx.db.delete(args.locationId);
  },
});
