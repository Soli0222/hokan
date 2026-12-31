import { randomUUID } from "node:crypto";
import { expect, it } from "vitest";
import { createApp } from "../app";

const app = createApp({ authMode: "disabled", enableStaticFallback: false });

it("round-trips date-only fields and timestamps and rolls back a failed replacement", async () => {
  const itemId = randomUUID();
  const timestamp = "2024-02-29T13:14:15.123Z";
  const item = {
    id: itemId,
    name: "Leap day item",
    category: "other",
    maker: null,
    model: null,
    acquiredOn: "2024-02-29",
    acquiredOnApprox: false,
    acquisitionType: null,
    purchasePrice: null,
    purchaseSource: null,
    conditionAtAcquisition: null,
    quantity: 1,
    purpose: null,
    location: null,
    status: "disposed",
    necessityTier: null,
    lastConfirmedOn: null,
    notes: null,
    createdAt: timestamp,
    updatedAt: timestamp,
    disposal: {
      id: randomUUID(),
      itemId,
      disposedOn: "2024-03-01",
      method: "discard",
      amount: null,
      channel: null,
      reason: null,
      notes: null,
      createdAt: timestamp,
      updatedAt: timestamp,
    },
    valuations: [{
      id: randomUUID(),
      itemId,
      estimatedResalePrice: 100,
      estimatedOn: "2024-02-29",
      liquidity: null,
      source: null,
      estimatedBy: "owner",
      createdAt: timestamp,
      updatedAt: timestamp,
    }],
  };
  function restore(items: (typeof item)[]) {
    return app.request("/api/import", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ formatVersion: 1, data: { items } }),
    });
  }

  const restored = await restore([item]);
  expect(restored.status).toBe(200);
  expect(await restored.json()).toEqual({ counts: { items: 1, disposals: 1, valuations: 1 } });

  const failed = await restore([{ ...item, name: "Do not persist" }, item]);
  expect(failed.status).toBe(500);

  const exported = await app.request("/api/export");
  expect(exported.status).toBe(200);
  expect(await exported.json()).toMatchObject({ data: { items: [item] } });
});
