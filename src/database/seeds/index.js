import { seedAddresses } from "./address.seed.js";

async function seed() {
  console.log("🌱 Seeding database...");

  await seedAddresses();

  console.log("✅ Seeding complete.");
}

seed()
  .catch((error) => {
    console.error("❌ Seeding failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    // Close the database connection here if your db.js
    // exposes a PostgreSQL pool, for example pool.end().
  });
