import {
  compareInventoryOrder,
  needsInventoryConfirmation,
  computeItemMetrics,
  daysBetween,
  selectSellCandidates,
  summarizeOwnedItems,
  todayDateString,
  type CategoryContextResponse,
  type DashboardResponse,
  type Disposal,
  type DisposalListEntry,
  type Item,
  type ItemMetrics,
  type ItemResponse,
  type SellCandidatesResponse,
  type Valuation,
} from "@hokan/shared";
import type {
  Disposal as DisposalRow,
  Item as ItemRow,
  PrismaClient,
  Valuation as ValuationRow,
} from "@hokan/db";
import { NotFoundError } from "../lib/http";
import type {
  categoryContextQuerySchema,
  createItemSchema,
  createValuationSchema,
  inventoryPendingQuerySchema,
  listItemsQuerySchema,
  updateItemSchema,
  upsertDisposalSchema,
} from "../schemas/items";
import type { z } from "zod";

type ItemWithRelations = Awaited<ReturnType<typeof getItemRow>>;

function itemsWithRelations(prisma: PrismaClient) {
  return prisma.orm.public.Item.include("disposal").include("valuations");
}

function toItem(row: ItemRow): Item {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    maker: row.maker,
    model: row.model,
    acquiredOn: row.acquiredOn,
    acquiredOnApprox: row.acquiredOnApprox,
    acquisitionType: row.acquisitionType,
    purchasePrice: row.purchasePrice,
    purchaseSource: row.purchaseSource,
    conditionAtAcquisition: row.conditionAtAcquisition,
    quantity: row.quantity,
    purpose: row.purpose,
    location: row.location,
    status: row.status,
    necessityTier: row.necessityTier,
    lastConfirmedOn: row.lastConfirmedOn,
    notes: row.notes,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function toDisposal(row: DisposalRow): Disposal {
  return {
    id: row.id,
    itemId: row.itemId,
    disposedOn: row.disposedOn,
    method: row.method,
    amount: row.amount,
    channel: row.channel,
    reason: row.reason,
    notes: row.notes,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function toValuation(row: ValuationRow): Valuation {
  return {
    id: row.id,
    itemId: row.itemId,
    estimatedResalePrice: row.estimatedResalePrice,
    estimatedOn: row.estimatedOn,
    liquidity: row.liquidity,
    source: row.source,
    estimatedBy: row.estimatedBy,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function toItemResponse(row: ItemWithRelations, today?: string): ItemResponse {
  const item = toItem(row);
  return {
    ...item,
    metrics: computeItemMetrics(item, row.disposal ? toDisposal(row.disposal) : null, row.valuations.map(toValuation), today),
  };
}

async function getItemRow(prisma: PrismaClient, id: string) {
  const row = await itemsWithRelations(prisma).whereUnique({ id }).first();
  if (!row) {
    throw new NotFoundError("Item not found");
  }
  return row;
}

export async function listItems(
  prisma: PrismaClient,
  query: z.infer<typeof listItemsQuerySchema>,
) {
  const name = query.name;
  let items = itemsWithRelations(prisma).where({
    ...(query.category ? { category: query.category } : {}),
    ...(query.status ? { status: query.status } : {}),
    ...(query.necessityTier ? { necessityTier: query.necessityTier } : {}),
  });
  if (name) items = items.where((row) => row.name.ilike(`%${name}%`));
  const rows = await items.orderBy([(row) => row.updatedAt.desc(), (row) => row.id.asc()]).all();
  return { items: rows.map((row) => toItemResponse(row)), total: rows.length };
}

export async function getItemDetail(prisma: PrismaClient, id: string) {
  const row = await getItemRow(prisma, id);
  return {
    item: toItemResponse(row),
    disposal: row.disposal ? toDisposal(row.disposal) : null,
    valuations: row.valuations
      .map(toValuation)
      .sort((a, b) => b.estimatedOn.localeCompare(a.estimatedOn) || b.createdAt.localeCompare(a.createdAt)),
  };
}

export async function createItem(prisma: PrismaClient, input: z.infer<typeof createItemSchema>) {
  const row = await prisma.orm.public.Item.create({
    name: input.name,
    category: input.category,
    maker: input.maker ?? null,
    model: input.model ?? null,
    acquiredOn: input.acquiredOn ?? null,
    acquiredOnApprox: input.acquiredOnApprox ?? false,
    acquisitionType: input.acquisitionType ?? null,
    purchasePrice: input.purchasePrice ?? null,
    purchaseSource: input.purchaseSource ?? null,
    conditionAtAcquisition: input.conditionAtAcquisition ?? null,
    quantity: input.quantity ?? 1,
    purpose: input.purpose ?? null,
    location: input.location ?? null,
    necessityTier: input.necessityTier ?? null,
    lastConfirmedOn: input.lastConfirmedOn ?? null,
    notes: input.notes ?? null,
  });
  return getItemDetail(prisma, row.id);
}

export async function updateItem(prisma: PrismaClient, id: string, input: z.infer<typeof updateItemSchema>) {
  await getItemRow(prisma, id);
  const data: z.infer<typeof updateItemSchema> = {};
  if (input.name !== undefined) data.name = input.name;
  if (input.category !== undefined) data.category = input.category;
  if (input.maker !== undefined) data.maker = input.maker;
  if (input.model !== undefined) data.model = input.model;
  if (input.acquiredOn !== undefined) data.acquiredOn = input.acquiredOn;
  if (input.acquiredOnApprox !== undefined) data.acquiredOnApprox = input.acquiredOnApprox;
  if (input.acquisitionType !== undefined) data.acquisitionType = input.acquisitionType;
  if (input.purchasePrice !== undefined) data.purchasePrice = input.purchasePrice;
  if (input.purchaseSource !== undefined) data.purchaseSource = input.purchaseSource;
  if (input.conditionAtAcquisition !== undefined) data.conditionAtAcquisition = input.conditionAtAcquisition;
  if (input.quantity !== undefined) data.quantity = input.quantity;
  if (input.purpose !== undefined) data.purpose = input.purpose;
  if (input.location !== undefined) data.location = input.location;
  if (input.necessityTier !== undefined) data.necessityTier = input.necessityTier;
  if (input.lastConfirmedOn !== undefined) data.lastConfirmedOn = input.lastConfirmedOn;
  if (input.notes !== undefined) data.notes = input.notes;
  if (Object.keys(data).length > 0) {
    await prisma.orm.public.Item.whereUnique({ id }).updateFirst(data);
  }
  return getItemDetail(prisma, id);
}

export async function deleteItem(prisma: PrismaClient, id: string) {
  const deleted = await prisma.orm.public.Item.whereUnique({ id }).deleteFirst();
  if (!deleted) throw new NotFoundError("Item not found");
}

export async function confirmItem(
  prisma: PrismaClient,
  id: string,
  necessityTier: Item["necessityTier"] | undefined,
) {
  await getItemRow(prisma, id);
  await prisma.orm.public.Item.whereUnique({ id }).updateFirst({
    lastConfirmedOn: todayDateString(),
    ...(necessityTier !== undefined ? { necessityTier } : {}),
  });
  return getItemDetail(prisma, id);
}

export async function upsertDisposal(
  prisma: PrismaClient,
  itemId: string,
  input: z.infer<typeof upsertDisposalSchema>,
) {
  const item = await getItemRow(prisma, itemId);
  const data = {
    disposedOn: input.disposedOn,
    method: input.method,
    amount: input.amount ?? null,
    channel: input.channel ?? null,
    reason: input.reason ?? null,
    notes: input.notes ?? null,
  };
  await prisma.transaction(async (tx) => {
    if (item.disposal) {
      const updated = await tx.orm.public.Disposal.where({ itemId }).updateFirst(data);
      if (!updated) throw new NotFoundError("Disposal not found");
    } else {
      await tx.orm.public.Disposal.create({ ...data, itemId });
    }
    const updated = await tx.orm.public.Item.whereUnique({ id: itemId }).updateFirst({ status: "disposed" });
    if (!updated) throw new NotFoundError("Item not found");
  });
  return getItemDetail(prisma, itemId);
}

export async function deleteDisposal(prisma: PrismaClient, itemId: string) {
  const item = await getItemRow(prisma, itemId);
  if (!item.disposal) {
    throw new NotFoundError("Disposal not found");
  }
  await prisma.transaction(async (tx) => {
    const deleted = await tx.orm.public.Disposal.where({ itemId }).deleteFirst();
    if (!deleted) throw new NotFoundError("Disposal not found");
    const updated = await tx.orm.public.Item.whereUnique({ id: itemId }).updateFirst({ status: "owned" });
    if (!updated) throw new NotFoundError("Item not found");
  });
  return getItemDetail(prisma, itemId);
}

export async function addValuation(
  prisma: PrismaClient,
  itemId: string,
  input: z.infer<typeof createValuationSchema>,
) {
  await getItemRow(prisma, itemId);
  await prisma.orm.public.Valuation.create({
    itemId,
    estimatedResalePrice: input.estimatedResalePrice,
    estimatedOn: input.estimatedOn ?? todayDateString(),
    liquidity: input.liquidity ?? null,
    source: input.source ?? null,
    estimatedBy: input.estimatedBy ?? "owner",
  });
  return getItemDetail(prisma, itemId);
}

export async function listValuations(prisma: PrismaClient, itemId: string) {
  await getItemRow(prisma, itemId);
  const rows = await prisma.orm.public.Valuation.where({ itemId })
    .orderBy([(row) => row.estimatedOn.desc(), (row) => row.createdAt.desc()])
    .all();
  return { items: rows.map(toValuation), total: rows.length };
}

export async function listDisposals(prisma: PrismaClient) {
  const rows = await prisma.orm.public.Disposal.include("item")
    .orderBy([(row) => row.disposedOn.desc(), (row) => row.id.asc()])
    .all();
  const items: DisposalListEntry[] = rows.map((row) => {
    const item = toItem(row.item);
    return {
      ...toDisposal(row),
      item: {
        id: item.id,
        name: item.name,
        category: item.category,
        purchasePrice: item.purchasePrice,
        acquiredOn: item.acquiredOn,
      },
      holdingDays: item.acquiredOn === null ? null : daysBetween(item.acquiredOn, row.disposedOn),
    };
  });
  return { items, total: items.length };
}

export async function getDashboard(prisma: PrismaClient): Promise<DashboardResponse> {
  // An outer join can repeatedly scan the latest-valuation rows when PostgreSQL
  // underestimates the owned count. Read both projections from the same snapshot.
  const { items, latest } = await prisma.transaction(async (tx) => {
    const items = await tx.query(prisma.raw.sql`
      SELECT id, category::text AS category,
             necessity_tier::text AS "necessityTier",
             purchase_price AS "purchasePrice",
             last_confirmed_on AS "lastConfirmedOn"
      FROM items
      WHERE status = 'owned'
    `.returnsRow({
      id: "pg/uuid@1",
      category: "pg/text@1",
      necessityTier: { codecId: "pg/text@1", nullable: true },
      purchasePrice: { codecId: "pg/int4@1", nullable: true },
      lastConfirmedOn: { codecId: "pg/date-string@1", nullable: true },
    }).build());
    const latest = items.length === 0 ? [] : await tx.query(prisma.raw.sql`
      SELECT DISTINCT ON (item_id) item_id AS "itemId", estimated_resale_price AS "estimatedResalePrice"
      FROM valuations
      ORDER BY item_id, estimated_on DESC, created_at DESC
    `.returnsRow({
      itemId: "pg/uuid@1",
      estimatedResalePrice: "pg/int4@1",
    }).build());
    return { items, latest };
  }, { isolationLevel: "RepeatableRead" });
  const resale = new Map(latest.map((valuation) => [valuation.itemId, valuation.estimatedResalePrice]));
  return summarizeOwnedItems(items.map((item) => ({
    ...item,
    estimatedResalePrice: resale.get(item.id) ?? null,
  })));
}

export async function getSellCandidates(prisma: PrismaClient, shortfall: number): Promise<SellCandidatesResponse> {
  const rows = await itemsWithRelations(prisma).where({ status: "owned" }).all();
  const resale = new Map<string, number>();
  const metricsById = new Map<string, ItemMetrics>();
  for (const row of rows) {
    const item = toItem(row);
    const metrics = computeItemMetrics(item, null, row.valuations.map(toValuation));
    metricsById.set(row.id, metrics);
    if (metrics.latestValuation) {
      resale.set(row.id, metrics.latestValuation.estimatedResalePrice);
    }
  }

  const result = selectSellCandidates(
    rows.map((row) => ({
      id: row.id,
      name: row.name,
      necessityTier: row.necessityTier,
      purchasePrice: row.purchasePrice,
    })),
    resale,
    shortfall,
  );

  const byId = new Map(rows.map((row) => [row.id, row]));
  return {
    shortfall,
    covered: result.covered,
    total: result.total,
    candidates: result.candidates.map((candidate) => ({
      ...candidate,
      item: toItemResponse(byId.get(candidate.itemId)!),
    })),
    excluded: result.excluded,
  };
}

export async function getCategoryContext(
  prisma: PrismaClient,
  query: z.infer<typeof categoryContextQuerySchema>,
): Promise<CategoryContextResponse> {
  const rows = await itemsWithRelations(prisma).where({ category: query.category })
    .orderBy([(row) => row.updatedAt.desc(), (row) => row.id.asc()])
    .all();

  const ownedItems: ItemResponse[] = [];
  const shortLivedDisposals: CategoryContextResponse["shortLivedDisposals"] = [];
  for (const row of rows) {
    const item = toItem(row);
    if (row.status === "owned") {
      ownedItems.push(toItemResponse(row));
      continue;
    }
    if (!row.disposal) {
      continue;
    }
    const disposal = toDisposal(row.disposal);
    const holdingDays = item.acquiredOn === null ? null : daysBetween(item.acquiredOn, disposal.disposedOn);
    if (holdingDays === null || holdingDays <= query.maxHoldingDays) {
      shortLivedDisposals.push({ item, disposal, holdingDays });
    }
  }

  return {
    category: query.category,
    maxHoldingDays: query.maxHoldingDays,
    ownedItems,
    shortLivedDisposals,
  };
}

export async function listInventoryPending(
  prisma: PrismaClient,
  query: z.infer<typeof inventoryPendingQuerySchema>,
) {
  const rows = await itemsWithRelations(prisma).where({
    status: "owned",
    ...(query.category ? { category: query.category } : {}),
    ...(query.location !== undefined ? { location: query.location === "unset" ? null : query.location } : {}),
  }).all();
  const items = rows
    .map((row) => toItemResponse(row))
    .filter((item) => needsInventoryConfirmation(item.lastConfirmedOn))
    .sort(compareInventoryOrder);
  return { items, total: items.length };
}
