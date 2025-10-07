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

export const getProducts = query({
  args: {
    categoryId: v.optional(v.id("categories")),
    supplierId: v.optional(v.id("suppliers")),
    search: v.optional(v.string()),
    includeInactive: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    await requireAuth(ctx);

    let products;

    if (args.search) {
      products = await ctx.db
        .query("products")
        .withSearchIndex("search_products", (q: any) => {
          let searchQuery = q.search("name", args.search!);
          if (args.categoryId) searchQuery = searchQuery.eq("categoryId", args.categoryId);
          if (args.supplierId) searchQuery = searchQuery.eq("supplierId", args.supplierId);
          if (!args.includeInactive) searchQuery = searchQuery.eq("isActive", true);
          return searchQuery;
        })
        .collect();
    } else if (args.categoryId) {
      products = await ctx.db
        .query("products")
        .withIndex("by_category", (q: any) => q.eq("categoryId", args.categoryId))
        .collect();
    } else if (args.supplierId) {
      products = await ctx.db
        .query("products")
        .withIndex("by_supplier", (q: any) => q.eq("supplierId", args.supplierId))
        .collect();
    } else {
      products = await ctx.db.query("products").collect();
    }
    
    const filteredProducts = products.filter(product => {
      if (!args.includeInactive && !product.isActive) return false;
      return true;
    });

    // Get stock levels for each product
    const productsWithStock = await Promise.all(
      filteredProducts.map(async (product) => {
        const stockLevels = await ctx.db
          .query("stockLevels")
          .withIndex("by_product", (q: any) => q.eq("productId", product._id))
          .collect();

        const totalStock = stockLevels.reduce((sum, stock) => sum + stock.quantity, 0);
        const totalReserved = stockLevels.reduce((sum, stock) => sum + stock.reservedQuantity, 0);

        // Get category and supplier names
        const category = product.categoryId ? await ctx.db.get(product.categoryId) : null;
        const supplier = product.supplierId ? await ctx.db.get(product.supplierId) : null;

        return {
          ...product,
          totalStock,
          availableStock: totalStock - totalReserved,
          isLowStock: totalStock <= product.reorderLevel,
          category: category?.name,
          supplier: supplier?.name,
        };
      })
    );

    return productsWithStock;
  },
});

export const getProduct = query({
  args: { productId: v.id("products") },
  handler: async (ctx, args) => {
    await requireAuth(ctx);

    const product = await ctx.db.get(args.productId);
    if (!product) return null;

    const stockLevels = await ctx.db
      .query("stockLevels")
      .withIndex("by_product", (q: any) => q.eq("productId", args.productId))
      .collect();

    const stockByLocation = await Promise.all(
      stockLevels.map(async (stock) => {
        const location = stock.locationId ? await ctx.db.get(stock.locationId) : null;
        return {
          ...stock,
          locationName: location?.name || "Default",
        };
      })
    );

    const category = product.categoryId ? await ctx.db.get(product.categoryId) : null;
    const supplier = product.supplierId ? await ctx.db.get(product.supplierId) : null;

    const totalStock = stockLevels.reduce((sum, stock) => sum + stock.quantity, 0);
    const totalReserved = stockLevels.reduce((sum, stock) => sum + stock.reservedQuantity, 0);

    return {
      ...product,
      category: category?.name,
      supplier: supplier?.name,
      totalStock,
      availableStock: totalStock - totalReserved,
      isLowStock: totalStock <= product.reorderLevel,
      stockByLocation,
    };
  },
});

export const createProduct = mutation({
  args: {
    name: v.string(),
    sku: v.string(),
    barcode: v.optional(v.string()),
    categoryId: v.optional(v.id("categories")),
    supplierId: v.optional(v.id("suppliers")),
    unitPrice: v.number(),
    reorderLevel: v.number(),
    description: v.optional(v.string()),
    unit: v.string(),
  },
  handler: async (ctx, args) => {
    const { userId } = await requirePermission(ctx, ["admin", "manager"]);

    // Check if SKU already exists
    const existingProduct = await ctx.db
      .query("products")
      .withIndex("by_sku", (q: any) => q.eq("sku", args.sku))
      .first();

    if (existingProduct) {
      throw new Error("Product with this SKU already exists");
    }

    const now = Date.now();
    const productId = await ctx.db.insert("products", {
      ...args,
      isActive: true,
      createdAt: now,
      createdBy: userId,
      updatedAt: now,
      updatedBy: userId,
    });

    // Create initial stock level entry (0 quantity)
    await ctx.db.insert("stockLevels", {
      productId,
      quantity: 0,
      reservedQuantity: 0,
      lastUpdated: now,
      updatedBy: userId,
    });

    return productId;
  },
});

export const updateProduct = mutation({
  args: {
    productId: v.id("products"),
    name: v.optional(v.string()),
    sku: v.optional(v.string()),
    barcode: v.optional(v.string()),
    categoryId: v.optional(v.id("categories")),
    supplierId: v.optional(v.id("suppliers")),
    unitPrice: v.optional(v.number()),
    reorderLevel: v.optional(v.number()),
    description: v.optional(v.string()),
    unit: v.optional(v.string()),
    isActive: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const { userId } = await requirePermission(ctx, ["admin", "manager"]);

    const { productId, ...updates } = args;

    // If updating SKU, check for duplicates
    if (updates.sku) {
      const existingProduct = await ctx.db
        .query("products")
        .withIndex("by_sku", (q: any) => q.eq("sku", updates.sku))
        .first();

      if (existingProduct && existingProduct._id !== productId) {
        throw new Error("Product with this SKU already exists");
      }
    }

    return await ctx.db.patch(productId, {
      ...updates,
      updatedAt: Date.now(),
      updatedBy: userId,
    });
  },
});

export const deleteProduct = mutation({
  args: { productId: v.id("products") },
  handler: async (ctx, args) => {
    await requirePermission(ctx, ["admin"]);

    // Check if product has stock movements
    const movements = await ctx.db
      .query("stockMovements")
      .withIndex("by_product", (q: any) => q.eq("productId", args.productId))
      .first();

    if (movements) {
      throw new Error("Cannot delete product with existing stock movements. Deactivate instead.");
    }

    // Delete stock levels
    const stockLevels = await ctx.db
      .query("stockLevels")
      .withIndex("by_product", (q: any) => q.eq("productId", args.productId))
      .collect();

    for (const stock of stockLevels) {
      await ctx.db.delete(stock._id);
    }

    // Delete product
    await ctx.db.delete(args.productId);
  },
});

export const getLowStockProducts = query({
  args: {},
  handler: async (ctx) => {
    await requireAuth(ctx);

    const products = await ctx.db.query("products").collect();
    const lowStockProducts = [];

    for (const product of products) {
      if (!product.isActive) continue;

      const stockLevels = await ctx.db
        .query("stockLevels")
        .withIndex("by_product", (q: any) => q.eq("productId", product._id))
        .collect();

      const totalStock = stockLevels.reduce((sum, stock) => sum + stock.quantity, 0);

      if (totalStock <= product.reorderLevel) {
        const category = product.categoryId ? await ctx.db.get(product.categoryId) : null;
        const supplier = product.supplierId ? await ctx.db.get(product.supplierId) : null;

        lowStockProducts.push({
          ...product,
          totalStock,
          category: category?.name,
          supplier: supplier?.name,
        });
      }
    }

    return lowStockProducts;
  },
});
