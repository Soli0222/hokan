#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/da9e906aa401824a56f74c2bd0ee82ffc0b66447e39fa8ca39424ca034cd5a39/contract';
import endContract from '../../snapshots/da9e906aa401824a56f74c2bd0ee82ffc0b66447e39fa8ca39424ca034cd5a39/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
  col,
  fn,
  lit,
  primaryKey,
  sql,
} from '@prisma/orm-postgres/migration';

export default class M extends Migration<never, End> {
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createSchema({ schema: 'public' }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'AcquisitionType',
        members: ['purchase', 'gift', 'prize', 'other'],
      }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'DisposalMethod',
        members: ['sale', 'trade_in', 'discard', 'transfer', 'donation', 'loss'],
      }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'DisposalReason',
        members: ['unused', 'replaced', 'broken', 'not_needed', 'cash', 'other'],
      }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'ItemCategory',
        members: [
          'pc_peripheral',
          'network',
          'audio',
          'appliance',
          'game',
          'hobby',
          'furniture',
          'vehicle',
          'books_media',
          'digital',
          'other',
        ],
      }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'ItemCondition',
        members: ['new', 'used'],
      }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'ItemStatus',
        members: ['owned', 'disposed'],
      }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'NecessityTier',
        members: ['essential', 'main', 'sub', 'dormant'],
      }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'ValuationEstimatedBy',
        members: ['owner', 'ai'],
      }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'ValuationLiquidity',
        members: ['high', 'medium', 'low'],
      }),
      this.createTable({
        schema: 'public',
        table: 'api_tokens',
        columns: [
          col('created_at', 'timestamp(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('last_used_at', 'timestamp(3)', {
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('name', 'character varying(100)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 100 } },
          }),
          col('read_only', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('revoked_at', 'timestamp(3)', {
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('token_hash', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'auth_sessions',
        columns: [
          col('created_at', 'timestamp(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('email', 'character varying(255)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 255 } },
          }),
          col('email_verified', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('expires_at', 'timestamp(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('issuer', 'character varying(255)', {
            notNull: true,
            default: lit(''),
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 255 } },
          }),
          col('last_used_at', 'timestamp(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('max_expires_at', 'timestamp(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('subject', 'character varying(255)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 255 } },
          }),
          col('token_hash', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('user_agent', 'character varying(255)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 255 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'disposals',
        columns: [
          col('amount', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('channel', 'character varying(200)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 200 } },
          }),
          col('created_at', 'timestamp(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('disposed_on', 'date', { notNull: true, codecRef: { codecId: 'pg/date-string@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('item_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('method', '"DisposalMethod"', {
            notNull: true,
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'DisposalMethod' } },
          }),
          col('notes', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('reason', '"DisposalReason"', {
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'DisposalReason' } },
          }),
          col('updated_at', 'timestamp(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'items',
        columns: [
          col('acquired_on', 'date', { codecRef: { codecId: 'pg/date-string@1' } }),
          col('acquired_on_approx', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('acquisition_type', '"AcquisitionType"', {
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'AcquisitionType' } },
          }),
          col('category', '"ItemCategory"', {
            notNull: true,
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'ItemCategory' } },
          }),
          col('condition_at_acquisition', '"ItemCondition"', {
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'ItemCondition' } },
          }),
          col('created_at', 'timestamp(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('last_confirmed_on', 'date', { codecRef: { codecId: 'pg/date-string@1' } }),
          col('location', 'character varying(200)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 200 } },
          }),
          col('maker', 'character varying(200)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 200 } },
          }),
          col('model', 'character varying(200)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 200 } },
          }),
          col('name', 'character varying(200)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 200 } },
          }),
          col('necessity_tier', '"NecessityTier"', {
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'NecessityTier' } },
          }),
          col('notes', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('purchase_price', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('purchase_source', 'character varying(200)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 200 } },
          }),
          col('purpose', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('quantity', 'int4', {
            notNull: true,
            default: lit(1),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('status', '"ItemStatus"', {
            notNull: true,
            default: lit('owned'),
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'ItemStatus' } },
          }),
          col('updated_at', 'timestamp(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'valuations',
        columns: [
          col('created_at', 'timestamp(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('estimated_by', '"ValuationEstimatedBy"', {
            notNull: true,
            default: lit('owner'),
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'ValuationEstimatedBy' } },
          }),
          col('estimated_on', 'date', { notNull: true, codecRef: { codecId: 'pg/date-string@1' } }),
          col('estimated_resale_price', 'int4', {
            notNull: true,
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('item_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('liquidity', '"ValuationLiquidity"', {
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'ValuationLiquidity' } },
          }),
          col('source', 'character varying(200)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 200 } },
          }),
          col('updated_at', 'timestamp(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createIndex({
        schema: 'public',
        table: 'api_tokens',
        index: 'api_tokens_token_hash_key',
        columns: ['token_hash'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'auth_sessions',
        index: 'auth_sessions_token_hash_key',
        columns: ['token_hash'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'disposals',
        index: 'disposals_item_id_key',
        columns: ['item_id'],
        extras: { unique: true },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'disposals',
        foreignKey: {
          name: 'disposals_item_id_fkey',
          columns: ['item_id'],
          references: { schema: 'public', table: 'items', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'valuations',
        foreignKey: {
          name: 'valuations_item_id_fkey',
          columns: ['item_id'],
          references: { schema: 'public', table: 'items', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
