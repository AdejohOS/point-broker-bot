import { db } from "../../database/db.js";
import { categories, subcategories } from "../../database/schema/index.js";
import { eq } from "drizzle-orm";
import { CategoryRepository } from "./category.repository.js";

export class CategoryService {
  static async createCategory(data) {
    const [category] = await db.insert(categories).values(data).returning();

    return category;
  }

  static async createSubcategory(data) {
    const [subcategory] = await db
      .insert(subcategories)
      .values(data)
      .returning();

    return subcategory;
  }

  static async getCategory(id) {
    const [category] = await db
      .select()
      .from(categories)
      .where(eq(categories.id, id))
      .limit(1);

    return category ?? null;
  }

  static async getSubcategory(id) {
    const [subcategory] = await db
      .select()
      .from(subcategories)
      .where(eq(subcategories.id, id))
      .limit(1);

    return subcategory ?? null;
  }

  static async updateCategory(id, data) {
    const [category] = await db
      .update(categories)
      .set({
        ...data,
        updatedAt: new Date(),
      })
      .where(eq(categories.id, id))
      .returning();

    return category ?? null;
  }

  static async updateSubcategory(id, data) {
    const [subcategory] = await db
      .update(subcategories)
      .set({
        ...data,
        updatedAt: new Date(),
      })
      .where(eq(subcategories.id, id))
      .returning();

    return subcategory ?? null;
  }

  static async deleteSubcategory(id) {
    return CategoryRepository.deleteSubcategoryIfEmpty(id);
  }

  static async deleteCategory(id) {
    return CategoryRepository.deleteCategoryIfEmpty(id);
  }
}
