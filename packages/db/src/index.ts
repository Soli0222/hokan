import type { FieldOutputTypes } from "../prisma/contract.d";

export { all, or } from "@prisma/orm-postgres/orm-client";
export { createPrismaClient, type PrismaClient, type TransactionClient } from "./client";

export type Item = FieldOutputTypes["public"]["Item"];
export type Disposal = FieldOutputTypes["public"]["Disposal"];
export type Valuation = FieldOutputTypes["public"]["Valuation"];
export type AuthSession = FieldOutputTypes["public"]["AuthSession"];
