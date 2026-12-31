import type { DataExportPayloadData } from "@hokan/shared";
import { all, type TransactionClient } from "@hokan/db";
import { prisma } from "../lib/db";
import type { ExportData } from "../schemas/data-transfer";

export async function buildExportData(tx: TransactionClient): Promise<DataExportPayloadData> {
  const items = await tx.orm.public.Item
    .include("disposal")
    .include("valuations")
    .orderBy([(row) => row.createdAt.asc(), (row) => row.id.asc()])
    .all();

  return {
    items: items.map((item) => ({
      id: item.id,
      name: item.name,
      category: item.category,
      maker: item.maker,
      model: item.model,
      acquiredOn: item.acquiredOn,
      acquiredOnApprox: item.acquiredOnApprox,
      acquisitionType: item.acquisitionType,
      purchasePrice: item.purchasePrice,
      purchaseSource: item.purchaseSource,
      conditionAtAcquisition: item.conditionAtAcquisition,
      quantity: item.quantity,
      purpose: item.purpose,
      location: item.location,
      status: item.status,
      necessityTier: item.necessityTier,
      lastConfirmedOn: item.lastConfirmedOn,
      notes: item.notes,
      createdAt: item.createdAt.toISOString(),
      updatedAt: item.updatedAt.toISOString(),
      disposal: item.disposal
        ? {
          id: item.disposal.id,
          itemId: item.disposal.itemId,
          disposedOn: item.disposal.disposedOn,
          method: item.disposal.method,
          amount: item.disposal.amount,
          channel: item.disposal.channel,
          reason: item.disposal.reason,
          notes: item.disposal.notes,
          createdAt: item.disposal.createdAt.toISOString(),
          updatedAt: item.disposal.updatedAt.toISOString(),
        }
        : null,
      valuations: item.valuations.map((valuation) => ({
        id: valuation.id,
        itemId: valuation.itemId,
        estimatedResalePrice: valuation.estimatedResalePrice,
        estimatedOn: valuation.estimatedOn,
        liquidity: valuation.liquidity,
        source: valuation.source,
        estimatedBy: valuation.estimatedBy,
        createdAt: valuation.createdAt.toISOString(),
        updatedAt: valuation.updatedAt.toISOString(),
      })),
    })),
  };
}

export async function replaceAllData(data: ExportData) {
  await prisma.transaction(async (tx) => {
    await tx.orm.public.Disposal.where(all()).deleteAll();
    await tx.orm.public.Valuation.where(all()).deleteAll();
    await tx.orm.public.Item.where(all()).deleteAll();

    for (const item of data.items) {
      const { disposal, valuations, ...fields } = item;
      await tx.orm.public.Item.create({
        ...fields,
        createdAt: new Date(fields.createdAt),
        updatedAt: new Date(fields.updatedAt),
      });

      if (disposal) {
        await tx.orm.public.Disposal.create({
          ...disposal,
          itemId: item.id,
          createdAt: new Date(disposal.createdAt),
          updatedAt: new Date(disposal.updatedAt),
        });
      }

      // Large backups can exceed PostgreSQL's bind parameter limit in one insert.
      const batchSize = 500;
      for (let start = 0; start < valuations.length; start += batchSize) {
        await tx.orm.public.Valuation.createAndCount(
          valuations.slice(start, start + batchSize).map((valuation) => ({
            ...valuation,
            itemId: item.id,
            createdAt: new Date(valuation.createdAt),
            updatedAt: new Date(valuation.updatedAt),
          })),
        );
      }
    }
  });

  return {
    items: data.items.length,
    disposals: data.items.filter((item) => item.disposal !== null).length,
    valuations: data.items.reduce((total, item) => total + item.valuations.length, 0),
  };
}
