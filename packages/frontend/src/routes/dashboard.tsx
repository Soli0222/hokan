import { ITEM_CATEGORY_LABELS, type DashboardResponse, type ItemCategoryValue } from "@hokan/shared";
import { ArrowRight, ChevronRight, ClipboardCheck, Folder } from "lucide-react";
import { Link } from "react-router-dom";
import { Table, TableWrapper } from "../components/ui/table";
import { useResource } from "../hooks/use-resource";
import { apiFetch } from "../lib/api";
import { formatYen } from "../lib/format";

const countFormatter = new Intl.NumberFormat("ja-JP");
const categoryCell = "px-2 py-2.5 first:pl-3 last:pr-3 sm:px-4";

function count(value: number) {
  return `${countFormatter.format(value)} 件`;
}

function SummaryGroup({ title, entries }: { title: string; entries: Array<[string, string]> }) {
  return (
    <section className="rounded-m bg-stripe px-4 py-3 sm:px-5">
      <h3 className="text-sm font-semibold">{title}</h3>
      <dl className="mt-1 divide-y divide-line text-sm">
        {entries.map(([label, value]) => (
          <div key={label} className="flex items-baseline justify-between gap-3 py-2">
            <dt className="text-ink-2">{label}</dt>
            <dd className="text-right font-data font-medium">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export function DashboardPage() {
  const { data, loading, error } = useResource<DashboardResponse>(
    () => apiFetch("/api/dashboard"),
    [],
  );

  if (loading) return <div className="text-sm text-ink-3">読み込み中…</div>;
  if (error || !data) return <div className="text-sm text-critical">{error ?? "取得に失敗しました"}</div>;

  return (
    <div className="grid gap-6 sm:gap-8">
      <header>
        <h1 className="page-title">ダッシュボード</h1>
        <p className="mt-1.5 text-sm text-ink-2">保有資産の集計と棚卸し</p>
      </header>

      <Link
        to="/inventory"
        className="group grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 rounded-m bg-sidebar p-3.5 transition-colors hover:bg-brand-selection sm:grid-cols-[auto_minmax(0,1fr)_auto_auto] sm:gap-x-4 sm:px-4 sm:py-3"
      >
        <span className="grid size-9 place-items-center rounded-s bg-brand-selection text-brand sm:row-span-2 sm:size-10">
          <ClipboardCheck aria-hidden="true" className="size-5" />
        </span>
        <span className="text-sm font-semibold sm:self-end">棚卸し対象</span>
        <span className="row-start-2 col-span-3 pl-12 text-xs leading-relaxed text-ink-2 sm:col-span-1 sm:col-start-2 sm:pl-0">
          未確認、または最終確認から180日を過ぎた物品
        </span>
        <span className="col-start-3 row-start-1 flex shrink-0 items-center gap-1 whitespace-nowrap font-data text-sm font-semibold text-brand sm:row-span-2">
          {count(data.heldOver180DaysCount)}
          <ChevronRight aria-hidden="true" className="size-4 sm:hidden" />
        </span>
        <span className="col-start-4 row-span-2 row-start-1 hidden items-center gap-1.5 border-l border-line pl-4 text-sm font-medium text-brand sm:flex">
          棚卸しを開く <ChevronRight aria-hidden="true" className="size-4" />
        </span>
      </Link>

      <section aria-labelledby="category-totals">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 id="category-totals" className="text-lg font-semibold">カテゴリ別集計</h2>
          <Link to="/items" className="inline-flex min-h-9 items-center gap-1.5 rounded-s px-2 text-sm font-medium text-brand hover:bg-brand-selection hover:text-brand-hover">
            物品一覧 <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
        </div>
        <TableWrapper>
          <Table aria-labelledby="category-totals" className="ledger-table w-full text-xs sm:text-sm [&_tbody_tr:nth-child(even)]:bg-stripe">
            <thead>
              <tr>
                <th scope="col" className={categoryCell}>カテゴリ</th>
                <th scope="col" className={`${categoryCell} text-right`}>件数</th>
                <th scope="col" className={`${categoryCell} text-right`}>取得額</th>
                <th scope="col" className={`${categoryCell} text-right`}>見込み額</th>
              </tr>
            </thead>
            <tbody>
              {data.categories.map((row) => {
                const label = ITEM_CATEGORY_LABELS[row.category as ItemCategoryValue];
                return (
                  <tr key={row.category}>
                    <th scope="row" className={categoryCell}>
                      <span className="flex items-center gap-1.5 sm:gap-2.5">
                        <Folder aria-hidden="true" className="size-4 shrink-0 fill-brand-selection text-brand sm:size-[18px]" />
                        {label ? (
                          <Link to={`/items?${new URLSearchParams({ category: row.category })}`} className="rounded-sm hover:text-brand hover:underline">{label}</Link>
                        ) : row.category}
                      </span>
                    </th>
                    <td className={`${categoryCell} text-right font-data`}>{countFormatter.format(row.ownedCount)}</td>
                    <td className={`${categoryCell} whitespace-nowrap text-right font-data`}>{formatYen(row.purchaseTotal)}</td>
                    <td className={`${categoryCell} whitespace-nowrap text-right font-data`}>{formatYen(row.estimatedResaleTotal)}</td>
                  </tr>
                );
              })}
              {data.categories.length === 0 && (
                <tr>
                  <td className="px-3 py-6 text-sm text-ink-2 sm:px-4" colSpan={4}>
                    保有中の物品はありません。<Link to="/items/new" className="rounded-sm font-medium text-brand underline">登録する</Link>
                  </td>
                </tr>
              )}
            </tbody>
          </Table>
        </TableWrapper>
      </section>

      <section aria-labelledby="asset-totals">
        <h2 id="asset-totals" className="mb-3 text-lg font-semibold">保有資産の内訳</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <SummaryGroup title="保有中" entries={[
            ["保有件数", count(data.ownedCount)],
            ["取得額の合計", formatYen(data.ownedPurchaseTotal)],
            ["売却見込み額", formatYen(data.ownedEstimatedResaleTotal)],
            ["実質コスト", formatYen(data.ownedEffectiveCostTotal)],
          ]} />
          <SummaryGroup title="眠り資産" entries={[
            ["眠り資産の件数", count(data.dormantCount)],
            ["取得額の合計", formatYen(data.dormantPurchaseTotal)],
            ["売却見込み額", formatYen(data.dormantEstimatedResaleTotal)],
          ]} />
        </div>
      </section>
    </div>
  );
}
