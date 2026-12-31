import { todayDateString } from "@hokan/shared";
import type { FieldInputTypes } from "../prisma/contract.d";
import type { PrismaClient, TransactionClient } from "./client";

export { resetAuth, resetDatabase, resetDatabaseForE2e } from "./reset";

export type TestPrisma = PrismaClient | TransactionClient;
type Fields = FieldInputTypes["public"];
export type SeedItem = Partial<Fields["Item"]> & Pick<Fields["Item"], "name" | "category">;
export type SeedDisposal = Partial<Fields["Disposal"]> & Pick<Fields["Disposal"], "itemId">;
export type SeedValuation = Partial<Fields["Valuation"]> & Pick<Fields["Valuation"], "itemId">;

export async function createItem(prisma: TestPrisma, data: SeedItem) {
  return prisma.orm.public.Item.include("disposal").include("valuations").create({
    name: data.name,
    category: data.category,
    maker: data.maker ?? null,
    model: data.model ?? null,
    acquiredOn: data.acquiredOn ?? null,
    acquiredOnApprox: data.acquiredOnApprox ?? false,
    acquisitionType: data.acquisitionType ?? null,
    purchasePrice: data.purchasePrice ?? null,
    purchaseSource: data.purchaseSource ?? null,
    conditionAtAcquisition: data.conditionAtAcquisition ?? null,
    quantity: data.quantity ?? 1,
    purpose: data.purpose ?? null,
    location: data.location ?? null,
    status: data.status ?? "owned",
    necessityTier: data.necessityTier ?? null,
    lastConfirmedOn: data.lastConfirmedOn ?? null,
    notes: data.notes ?? null,
  });
}

export async function createDisposal(prisma: TestPrisma, data: SeedDisposal) {
  return prisma.orm.public.Disposal.create({
    itemId: data.itemId,
    disposedOn: data.disposedOn ?? todayDateString(),
    method: data.method ?? "discard",
    amount: data.amount ?? null,
    channel: data.channel ?? null,
    reason: data.reason ?? null,
    notes: data.notes ?? null,
  });
}

export async function createValuation(prisma: TestPrisma, data: SeedValuation) {
  return prisma.orm.public.Valuation.create({
    itemId: data.itemId,
    estimatedResalePrice: data.estimatedResalePrice ?? 0,
    estimatedOn: data.estimatedOn ?? todayDateString(),
    liquidity: data.liquidity ?? null,
    source: data.source ?? null,
    estimatedBy: data.estimatedBy ?? "owner",
  });
}
