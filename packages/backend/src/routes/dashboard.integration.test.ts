import { expect, it } from "vitest";
import { createApp } from "../app";
import { testPrisma } from "../test-helpers/db";

it("summarizes owned items using the latest valuation by date and creation time", async () => {
  const owned = await testPrisma.orm.public.Item.create({
    name: "Owned",
    category: "game",
    purchasePrice: 1000,
    necessityTier: "dormant",
  });
  const gift = await testPrisma.orm.public.Item.create({ name: "Gift", category: "game" });
  const disposed = await testPrisma.orm.public.Item.create({
    name: "Disposed",
    category: "other",
    purchasePrice: 5000,
    status: "disposed",
  });
  await testPrisma.orm.public.Valuation.createAndCount([
    { itemId: owned.id, estimatedOn: "2024-02-28", createdAt: new Date("2024-03-03"), estimatedResalePrice: 900 },
    { itemId: owned.id, estimatedOn: "2024-02-29", createdAt: new Date("2024-03-01"), estimatedResalePrice: 500 },
    { itemId: owned.id, estimatedOn: "2024-02-29", createdAt: new Date("2024-03-02"), estimatedResalePrice: 600 },
    { itemId: gift.id, estimatedOn: "2024-02-29", createdAt: new Date("2024-03-01"), estimatedResalePrice: 100 },
    { itemId: disposed.id, estimatedOn: "2024-02-29", createdAt: new Date("2024-03-01"), estimatedResalePrice: 4000 },
  ]);

  const app = createApp({ authMode: "disabled", enableStaticFallback: false });
  const response = await app.request("/api/dashboard");
  expect(response.status).toBe(200);
  expect(await response.json()).toMatchObject({
    ownedCount: 2,
    ownedPurchaseTotal: 1000,
    ownedEstimatedResaleTotal: 700,
    ownedEffectiveCostTotal: 400,
    dormantCount: 1,
    heldOver180DaysCount: 2,
    categories: [{ category: "game", ownedCount: 2, purchaseTotal: 1000, estimatedResaleTotal: 700 }],
  });
});
