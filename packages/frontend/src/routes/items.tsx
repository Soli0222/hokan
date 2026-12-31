import type { ItemListResponse, ItemResponse, ItemStatusValue } from "@hokan/shared";
import { ChevronRight, Package, Plus, Search } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { ResponsiveTable, type ResponsiveTableColumn } from "../components/ui/responsive-table";
import { SegmentedControl } from "../components/ui/segmented-control";
import { Select } from "../components/ui/select";
import { useResource } from "../hooks/use-resource";
import { apiFetch } from "../lib/api";
import { formatDateWithYear, formatYen } from "../lib/format";
import {
  ITEM_CATEGORIES,
  ITEM_CATEGORY_LABELS,
  NECESSITY_TIERS,
  NECESSITY_TIER_LABELS,
  type ItemCategoryValue,
  type NecessityTierValue,
} from "@hokan/shared";

const STATUS_OPTIONS: Array<{ value: ItemStatusValue | "all"; label: string }> = [
  { value: "owned", label: "保有中" },
  { value: "disposed", label: "処分済み" },
  { value: "all", label: "すべて" },
];

const categoryLabel = (item: ItemResponse) => ITEM_CATEGORY_LABELS[item.category as ItemCategoryValue] ?? item.category;
const tierLabel = (item: ItemResponse) => item.necessityTier ? NECESSITY_TIER_LABELS[item.necessityTier as NecessityTierValue] : "—";
const acquiredOn = (item: ItemResponse) => formatDateWithYear(item.acquiredOn) + (item.acquiredOnApprox ? " 頃" : "");
const confirmedOn = (item: ItemResponse) => item.lastConfirmedOn ? formatDateWithYear(item.lastConfirmedOn) : "未確認";
const estimate = (item: ItemResponse) => formatYen(item.metrics.latestValuation?.estimatedResalePrice);
const itemPath = (item: ItemResponse) => `/items/${item.id}`;

function ItemName({ item }: { item: ItemResponse }) {
  const metadata = [[item.maker, item.model].filter(Boolean).join(" "), item.location].filter(Boolean).join(" · ");
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <Package aria-hidden="true" className="size-[18px] shrink-0 text-brand" />
      <div className="min-w-0">
        <div className="break-words font-medium">{item.name}</div>
        {metadata && <div className="mt-0.5 break-words text-xs text-ink-3">{metadata}</div>}
      </div>
    </div>
  );
}

const columns: ReadonlyArray<ResponsiveTableColumn<ItemResponse>> = [
  {
    key: "name", header: "物品",
    render: (item) => <Link to={itemPath(item)} className="block rounded-s hover:text-brand"><ItemName item={item} /></Link>,
  },
  { key: "category", header: "カテゴリ", render: categoryLabel },
  { key: "tier", header: "必要度", render: tierLabel },
  { key: "purchase", header: "取得価格", align: "right", className: "font-data whitespace-nowrap", render: (item) => formatYen(item.purchasePrice) },
  { key: "estimate", header: "見込み額", align: "right", className: "font-data whitespace-nowrap", render: estimate },
  { key: "effective", header: "実質コスト", align: "right", className: "font-data whitespace-nowrap", render: (item) => formatYen(item.metrics.effectiveCost) },
  { key: "acquired", header: "取得日", align: "right", className: "font-data whitespace-nowrap", render: acquiredOn },
  { key: "confirmed", header: "最終確認日", align: "right", className: "font-data whitespace-nowrap", render: confirmedOn },
];

function MobileItemRow({ item }: { item: ItemResponse }) {
  return (
    <Link to={itemPath(item)} className="block px-2.5 py-3 hover:bg-brand-selection">
      <div className="flex items-center justify-between gap-2">
        <ItemName item={item} />
        <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-brand" />
      </div>
      <p className="mt-1 pl-7 text-xs text-ink-2">
        {categoryLabel(item)}{item.necessityTier && ` · ${tierLabel(item)}`}
      </p>
      <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1.5 pl-7 text-xs">
        {[
          ["取得価格", formatYen(item.purchasePrice)],
          ["実質コスト", formatYen(item.metrics.effectiveCost)],
          ["見込み額", estimate(item)],
          ["最終確認日", confirmedOn(item)],
          ["取得日", acquiredOn(item)],
        ].map(([label, value]) => (
          <div key={label} className="min-w-0">
            <dt className="text-ink-2">{label}</dt>
            <dd className="mt-0.5 break-words font-data font-medium">{value}</dd>
          </div>
        ))}
      </dl>
    </Link>
  );
}

export function ItemsPage() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [nameInput, setNameInput] = useState(params.get("name") ?? "");

  const name = params.get("name") ?? "";
  const category = params.get("category") ?? "";
  const status = (params.get("status") ?? "owned") as ItemStatusValue | "all";
  const necessityTier = params.get("tier") ?? "";

  const query = new URLSearchParams();
  if (name) query.set("name", name);
  if (category) query.set("category", category);
  if (status !== "all") query.set("status", status);
  if (necessityTier) query.set("necessityTier", necessityTier);

  const { data, loading, error } = useResource<ItemListResponse>(
    () => apiFetch(`/api/items?${query.toString()}`),
    [name, category, status, necessityTier],
  );

  function updateParam(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  }

  return (
    <div className="grid gap-4">
      <header className="flex items-center justify-between gap-2">
        <h1 className="page-title">物品一覧</h1>
        <Button onClick={() => navigate("/items/new")}><Plus aria-hidden="true" className="size-4" />登録する</Button>
      </header>

      <form
        className="grid grid-cols-2 gap-2 rounded-m bg-stripe p-3 sm:grid-cols-[minmax(0,1fr)_auto_auto]"
        onSubmit={(event) => {
          event.preventDefault();
          updateParam("name", nameInput.trim());
        }}
      >
        <div className="col-span-2 flex min-w-0 gap-2 sm:col-span-1">
          <div className="relative min-w-0 flex-1">
            <Search aria-hidden="true" className="pointer-events-none absolute top-3.5 left-3 size-4 text-ink-3" />
            <Input
              aria-label="物品名で検索"
              placeholder="物品名で検索"
              className="pl-9"
              value={nameInput}
              onChange={(event) => setNameInput(event.target.value)}
            />
          </div>
          <Button type="submit" variant="secondary" className="shrink-0">検索</Button>
        </div>
        <Select aria-label="カテゴリ" value={category} onChange={(e) => updateParam("category", e.target.value)}>
          <option value="">カテゴリ: すべて</option>
          {ITEM_CATEGORIES.map((c) => (
            <option key={c} value={c}>{ITEM_CATEGORY_LABELS[c as ItemCategoryValue]}</option>
          ))}
        </Select>
        <Select aria-label="必要度" value={necessityTier} onChange={(e) => updateParam("tier", e.target.value)}>
          <option value="">必要度: すべて</option>
          {NECESSITY_TIERS.map((t) => (
            <option key={t} value={t}>{NECESSITY_TIER_LABELS[t as NecessityTierValue]}</option>
          ))}
        </Select>
      </form>

      <SegmentedControl
        aria-label="ステータス"
        options={STATUS_OPTIONS}
        value={status}
        onChange={(value) => updateParam("status", value)}
        className="max-w-xs"
      />

      {loading ? <div className="text-sm text-ink-3">読み込み中…</div> : null}
      {error ? <div className="text-sm text-critical">{error}</div> : null}

      {data ? (
        <div>
          <ResponsiveTable
            columns={columns}
            rows={data.items}
            rowKey={(item) => item.id}
            emptyMessage="該当する物品はありません。"
            mobileRow={(item) => <MobileItemRow item={item} />}
            onRowClick={(item) => navigate(itemPath(item))}
            breakpoint={900}
          />
          <p className="px-3 py-3 text-xs text-ink-3 font-data">{data.total} 件</p>
        </div>
      ) : null}
    </div>
  );
}
