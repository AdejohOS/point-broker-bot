import { db } from "../../database/db.js";
import {
  categories,
  subcategories,
  products,
} from "../../database/schema/index.js";
import { eq, asc, count } from "drizzle-orm";

export class CategoryRepository {
  static async findAll() {
    return db.select().from(categories).orderBy(asc(categories.name));
  }

  static async findSubcategories(categoryId) {
    return db
      .select()
      .from(subcategories)
      .where(eq(subcategories.categoryId, categoryId))
      .orderBy(asc(subcategories.name));
  }

  static async findSubcategoryById(id) {
    const [subcategory] = await db
      .select()
      .from(subcategories)
      .where(eq(subcategories.id, id))
      .limit(1);

    return subcategory ?? null;
  }

  static async findCategoryById(id) {
    const [category] = await db
      .select()
      .from(categories)
      .where(eq(categories.id, id))
      .limit(1);

    return category ?? null;
  }

  // Delete a subcategory only when it contains no products.
  static async deleteSubcategoryIfEmpty(id) {
    return db.transaction(async (tx) => {
      const [subcategory] = await tx
        .select()
        .from(subcategories)
        .where(eq(subcategories.id, id))
        .limit(1);

      if (!subcategory) {
        return { success: false, reason: "not_found" };
      }

      const [result] = await tx
        .select({ total: count() })
        .from(products)
        .where(eq(products.subcategoryId, id));

      if (Number(result.total) > 0) {
        return { success: false, reason: "has_products" };
      }

      await tx.delete(subcategories).where(eq(subcategories.id, id));

      return { success: true };
    });
  }

  // Delete a category only when it contains no subcategories.
  static async deleteCategoryIfEmpty(id) {
    return db.transaction(async (tx) => {
      const [category] = await tx
        .select()
        .from(categories)
        .where(eq(categories.id, id))
        .limit(1);

      if (!category) {
        return { success: false, reason: "not_found" };
      }

      const [result] = await tx
        .select({ total: count() })
        .from(subcategories)
        .where(eq(subcategories.categoryId, id));

      if (Number(result.total) > 0) {
        return { success: false, reason: "has_subcategories" };
      }

      await tx.delete(categories).where(eq(categories.id, id));

      return { success: true };
    });
  }
}
