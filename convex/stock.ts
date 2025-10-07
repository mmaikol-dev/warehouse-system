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

export const getStockMovements = query({
  args: {
    productId: v.optional(v.id("products")),
    type: v.optional(v.union(v.literal("inbound"), v.literal("outbound"), v.literal("adjustment"), v.literal("transfer"))),
    startDate: v.optional(v.number()),
    endDate: v.optional(v.number()),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    await requireAuth(ctx);

    let movements;

    if (args.productId) {
      movements = await ctx.db
        .query("stockMovements")
        .withIndex("by_product", (q: any) => q.eq("productId", args.productId))
        .order("desc")
        .collect();
    } else if (args.type) {
      movements = await ctx.db
        .query("stockMovements")
        .withIndex("by_type", (q: any) => q.eq("type", args.type))
        .order("desc")
        .collect();
    } else {
      movements = await ctx.db
        .query("stockMovements")
        .withIndex("by_date")
        .order("desc")
        .collect();
    }

    // Filter by date range if provided
    if (args.startDate || args.endDate) {
      movements = movements.filter(movement => {
        if (args.startDate && movement.createdAt < args.startDate) return false;
        if (args.endDate && movement.createdAt > args.endDate) return false;
        return true;
      });
    }

    // Apply limit
    if (args.limit) {
      movements = movements.slice(0, args.limit);
    }

    // Enrich with product and location details
    const enrichedMovements = await Promise.all(
      movements.map(async (movement) => {
        const product = await ctx.db.get(movement.productId);
        const location = movement.locationId ? await ctx.db.get(movement.locationId) : null;
        const fromLocation = movement.fromLocationId ? await ctx.db.get(movement.fromLocationId) : null;
        const toLocation = movement.toLocationId ? await ctx.db.get(movement.toLocationId) : null;
        const user = await ctx.db.get(movement.createdBy);

        return {
          ...movement,
          productName: product?.name,
          productSku: product?.sku,
          locationName: location?.name,
          fromLocationName: fromLocation?.name,
          toLocationName: toLocation?.name,
          createdByName: user?.name || user?.email,
        };
      })
    );

    return enrichedMovements;
  },
});

export const recordStockMovement = mutation({
  args: {
    productId: v.id("products"),
    locationId: v.optional(v.id("locations")),
    type: v.union(v.literal("inbound"), v.literal("outbound"), v.literal("adjustment"), v.literal("transfer")),
    quantity: v.number(),
    unitPrice: v.optional(v.number()),
    reference: v.optional(v.string()),
    notes: v.optional(v.string()),
    reason: v.optional(v.string()),
    fromLocationId: v.optional(v.id("locations")),
    toLocationId: v.optional(v.id("locations")),
  },
  handler: async (ctx, args) => {
    const { userId } = await requireAuth(ctx);

    const product = await ctx.db.get(args.productId);
    if (!product) throw new Error("Product not found");

    const now = Date.now();
    const totalValue = args.unitPrice ? Math.abs(args.quantity) * args.unitPrice : undefined;

    // For transfers, handle both locations
    if (args.type === "transfer") {
      if (!args.fromLocationId || !args.toLocationId) {
        throw new Error("Transfer requires both from and to locations");
      }

      // Check if source location has enough stock
      const fromStock = await ctx.db
        .query("stockLevels")
        .withIndex("by_product_location", (q: any) => 
          q.eq("productId", args.productId).eq("locationId", args.fromLocationId)
        )
        .first();

      if (!fromStock || fromStock.quantity < Math.abs(args.quantity)) {
        throw new Error("Insufficient stock in source location");
      }

      // Update source location (decrease)
      await ctx.db.patch(fromStock._id, {
        quantity: fromStock.quantity - Math.abs(args.quantity),
        lastUpdated: now,
        updatedBy: userId,
      });

      // Update or create destination location (increase)
      const toStock = await ctx.db
        .query("stockLevels")
        .withIndex("by_product_location", (q: any) => 
          q.eq("productId", args.productId).eq("locationId", args.toLocationId)
        )
        .first();

      if (toStock) {
        await ctx.db.patch(toStock._id, {
          quantity: toStock.quantity + Math.abs(args.quantity),
          lastUpdated: now,
          updatedBy: userId,
        });
      } else {
        await ctx.db.insert("stockLevels", {
          productId: args.productId,
          locationId: args.toLocationId,
          quantity: Math.abs(args.quantity),
          reservedQuantity: 0,
          lastUpdated: now,
          updatedBy: userId,
        });
      }
    } else {
      // Handle regular stock movements
      let stockLevel;
      
      if (args.locationId) {
        stockLevel = await ctx.db
          .query("stockLevels")
          .withIndex("by_product_location", (q: any) => 
            q.eq("productId", args.productId).eq("locationId", args.locationId)
          )
          .first();
      } else {
        stockLevel = await ctx.db
          .query("stockLevels")
          .withIndex("by_product", (q: any) => q.eq("productId", args.productId))
          .filter((q: any) => q.eq(q.field("locationId"), undefined))
          .first();
      }

      if (!stockLevel) {
        // Create new stock level if it doesn't exist
        if (args.quantity < 0) {
          throw new Error("Cannot reduce stock below zero for new product location");
        }

        await ctx.db.insert("stockLevels", {
          productId: args.productId,
          locationId: args.locationId,
          quantity: args.quantity,
          reservedQuantity: 0,
          lastUpdated: now,
          updatedBy: userId,
        });
      } else {
        const newQuantity = stockLevel.quantity + args.quantity;
        
        if (newQuantity < 0) {
          throw new Error("Cannot reduce stock below zero");
        }

        await ctx.db.patch(stockLevel._id, {
          quantity: newQuantity,
          lastUpdated: now,
          updatedBy: userId,
        });
      }
    }

    // Record the movement
    const movementId = await ctx.db.insert("stockMovements", {
      ...args,
      totalValue,
      createdAt: now,
      createdBy: userId,
    });

    // Log audit trail
    await ctx.db.insert("auditLogs", {
      userId,
      action: `Stock ${args.type}`,
      entityType: "stock",
      entityId: movementId,
      newValues: JSON.stringify({
        productId: args.productId,
        quantity: args.quantity,
        type: args.type,
        reference: args.reference,
      }),
      timestamp: now,
    });

    return movementId;
  },
});

export const getStockLevels = query({
  args: {
    productId: v.optional(v.id("products")),
    locationId: v.optional(v.id("locations")),
    lowStockOnly: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    await requireAuth(ctx);

    let stockLevels;

    if (args.productId) {
      stockLevels = await ctx.db
        .query("stockLevels")
        .withIndex("by_product", (q: any) => q.eq("productId", args.productId))
        .collect();
    } else if (args.locationId) {
      stockLevels = await ctx.db
        .query("stockLevels")
        .withIndex("by_location", (q: any) => q.eq("locationId", args.locationId))
        .collect();
    } else {
      stockLevels = await ctx.db.query("stockLevels").collect();
    }

    const enrichedStockLevels = await Promise.all(
      stockLevels.map(async (stock) => {
        const product = await ctx.db.get(stock.productId);
        const location = stock.locationId ? await ctx.db.get(stock.locationId) : null;

        const isLowStock = product ? stock.quantity <= product.reorderLevel : false;

        return {
          ...stock,
          productName: product?.name,
          productSku: product?.sku,
          reorderLevel: product?.reorderLevel,
          locationName: location?.name || "Default",
          isLowStock,
          availableQuantity: stock.quantity - stock.reservedQuantity,
        };
      })
    );

    if (args.lowStockOnly) {
      return enrichedStockLevels.filter(stock => stock.isLowStock);
    }

    return enrichedStockLevels;
  },
});

export const getDashboardStats = query({
  args: {},
  handler: async (ctx) => {
    await requireAuth(ctx);

    const products = await ctx.db.query("products").collect();
    const activeProducts = products.filter(p => p.isActive);

    const stockLevels = await ctx.db.query("stockLevels").collect();
    
    let totalValue = 0;
    let lowStockCount = 0;
    let outOfStockCount = 0;

    for (const product of activeProducts) {
      const productStock = stockLevels.filter(s => s.productId === product._id);
      const totalQuantity = productStock.reduce((sum, s) => sum + s.quantity, 0);
      
      totalValue += totalQuantity * product.unitPrice;
      
      if (totalQuantity === 0) {
        outOfStockCount++;
      } else if (totalQuantity <= product.reorderLevel) {
        lowStockCount++;
      }
    }

    // Get recent movements (last 7 days)
    const weekAgo = Date.now() - (7 * 24 * 60 * 60 * 1000);
    const recentMovements = await ctx.db
      .query("stockMovements")
      .withIndex("by_date", (q: any) => q.gte("createdAt", weekAgo))
      .collect();

    const inboundCount = recentMovements.filter(m => m.type === "inbound").length;
    const outboundCount = recentMovements.filter(m => m.type === "outbound").length;

    return {
      totalProducts: activeProducts.length,
      totalValue: Math.round(totalValue * 100) / 100,
      lowStockCount,
      outOfStockCount,
      recentInbound: inboundCount,
      recentOutbound: outboundCount,
    };
  },
});
