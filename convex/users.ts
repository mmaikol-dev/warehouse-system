import { v } from "convex/values";
import { query, mutation } from "./_generated/server";
import { getAuthUserId } from "@convex-dev/auth/server";

export const getCurrentUser = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;

    const user = await ctx.db.get(userId);
    if (!user) return null;

    const profile = await ctx.db
      .query("userProfiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();

    return {
      ...user,
      profile,
    };
  },
});

export const createUserProfile = mutation({
  args: {
    role: v.union(v.literal("admin"), v.literal("manager"), v.literal("staff")),
    name: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    // Check if profile already exists
    const existingProfile = await ctx.db
      .query("userProfiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();

    if (existingProfile) {
      throw new Error("User profile already exists");
    }

    return await ctx.db.insert("userProfiles", {
      userId,
      role: args.role,
      name: args.name,
      createdAt: Date.now(),
    });
  },
});

export const updateUserProfile = mutation({
  args: {
    profileId: v.id("userProfiles"),
    role: v.optional(v.union(v.literal("admin"), v.literal("manager"), v.literal("staff"))),
    name: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const currentUser = await ctx.db
      .query("userProfiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();

    if (!currentUser || (currentUser.role !== "admin" && currentUser.role !== "manager")) {
      throw new Error("Insufficient permissions");
    }

    const updates: any = {};
    if (args.role !== undefined) updates.role = args.role;
    if (args.name !== undefined) updates.name = args.name;

    return await ctx.db.patch(args.profileId, updates);
  },
});

export const getAllUsers = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const currentUser = await ctx.db
      .query("userProfiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();

    if (!currentUser || (currentUser.role !== "admin" && currentUser.role !== "manager")) {
      throw new Error("Insufficient permissions");
    }

    const profiles = await ctx.db.query("userProfiles").collect();
    const users = await Promise.all(
      profiles.map(async (profile) => {
        const user = await ctx.db.get(profile.userId);
        return {
          ...profile,
          email: user?.email,
        };
      })
    );

    return users;
  },
});
