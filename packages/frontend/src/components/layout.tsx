import type { InventoryPendingResponse } from "@hokan/shared";
import type { PropsWithChildren } from "react";
import { useEffect, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { OfflineBanner } from "./offline-banner";
import { apiFetch } from "../lib/api";
import { cn } from "../lib/utils";
import {
  Ellipsis,
  ClipboardCheck,
  List,
  ListChecks,
  Package,
  Settings,
} from "lucide-react";

type NavItem = { to: string; label: string; icon: typeof Package };
type NavGroup = { heading: string; items: NavItem[] };

const navGroups: NavGroup[] = [
  {
    heading: "台帳",
    items: [
      { to: "/", label: "ダッシュボード", icon: List },
      { to: "/items", label: "物品", icon: Package },
      { to: "/disposals", label: "処分履歴", icon: ListChecks },
      { to: "/inventory", label: "棚卸し", icon: ClipboardCheck },
    ],
  },
  {
    heading: "システム",
    items: [{ to: "/data", label: "データ管理", icon: Settings }],
  },
];

const allNavItems = navGroups.flatMap((group) => group.items);

// モバイル下部タブバー。ハンバーガー＋2 列グリッドの代わりに、週次ループに沿う 4 項目のみを常設する。
const mobileTabs: Array<{ key: string; label: string; icon: typeof Package; to?: string; groupItems?: NavItem[] }> = [
  { key: "dashboard", label: "ダッシュボード", icon: List, to: "/" },
  { key: "items", label: "物品", icon: Package, to: "/items" },
  { key: "inventory", label: "棚卸し", icon: ClipboardCheck, to: "/inventory" },
  {
    key: "more",
    label: "その他",
    icon: Ellipsis,
    groupItems: allNavItems.filter((item) => item.to === "/disposals" || item.to === "/data"),
  },
];

/** 棚卸し項目に出す未確認件数。取得失敗時は静かに省略する。 */
function usePendingCount(pathname: string) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let active = true;
    apiFetch<InventoryPendingResponse>("/api/dashboard/inventory-pending")
      .then((response) => {
        if (active) {
          setCount(response.total);
        }
      })
      .catch(() => {
        // バッジは補助情報なので、失敗しても画面を邪魔しない。
      });

    return () => {
      active = false;
    };
    // ページ遷移のたびに件数を追随させる（確認操作後の反映のため）。
  }, [pathname]);

  return count;
}

export function AppLayout({ children }: PropsWithChildren) {
  const [openTabKey, setOpenTabKey] = useState<string | null>(null);
  const { pathname } = useLocation();
  const pendingCount = usePendingCount(pathname);

  return (
    <>
      <OfflineBanner />
      <div className="flex min-h-dvh w-full flex-col lg:flex-row">
        <header className="flex items-center gap-2.5 border-b border-line bg-sidebar px-4 py-3 lg:hidden">
          <Package aria-hidden="true" className="size-[18px] text-brand" />
          <span className="text-sm font-semibold">hokan</span>
        </header>

        <aside className="hidden w-56 shrink-0 border-r border-line bg-sidebar lg:block">
          <div className="sticky top-0 px-3.5 py-6">
            <div className="mb-8 flex items-center gap-3 px-2.5">
              <span className="grid size-9 shrink-0 place-items-center rounded-s bg-brand-selection text-brand">
                <Package aria-hidden="true" className="size-5" />
              </span>
              <div>
                <div className="font-semibold leading-tight">hokan</div>
                <div className="mt-0.5 text-xs text-ink-2">物品管理台帳</div>
              </div>
            </div>
            <nav aria-label="台帳ナビゲーション" className="grid gap-7">
              {navGroups.map((group) => (
                <div key={group.heading} className="grid gap-1.5">
                  <div className="px-2.5 text-xs font-medium text-ink-3">
                    {group.heading}
                  </div>
                  <div className="grid gap-1">
                    {group.items.map((item) => (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        className={({ isActive }) =>
                          cn(
                            "flex min-w-0 items-center gap-2.5 rounded-s px-2.5 py-2 text-sm font-medium transition-colors",
                            isActive ? "bg-brand-selection text-brand" : "text-ink-2 hover:bg-stripe hover:text-ink",
                          )
                        }
                      >
                        <item.icon aria-hidden="true" className="h-4 w-4 shrink-0" />
                        <span className="truncate">{item.label}</span>
                        {item.to === "/inventory" && pendingCount > 0 ? (
                          <span
                            aria-label={`未確認 ${pendingCount} 件`}
                            className="font-data ml-auto shrink-0 text-xs font-semibold"
                          >
                            {pendingCount}
                          </span>
                        ) : null}
                      </NavLink>
                    ))}
                </div>
              </div>
            ))}
            </nav>
          </div>
        </aside>

        <main className="min-w-0 flex-1 px-4 pt-5 pb-[calc(5.5rem+env(safe-area-inset-bottom))] sm:px-6 sm:pt-7 lg:px-9 lg:py-9 xl:px-12">
          <div className="mx-auto max-w-[1100px]">{children}</div>
        </main>

        <nav
          aria-label="モバイルナビゲーション"
          className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-sidebar pb-[env(safe-area-inset-bottom)] lg:hidden"
        >
          <div className="grid grid-cols-4">
            {mobileTabs.map((tab) => {
              const isActive = tab.to
                ? tab.to === "/"
                  ? pathname === "/"
                  : pathname.startsWith(tab.to)
                : (tab.groupItems ?? []).some((item) => pathname.startsWith(item.to));

              if (tab.to) {
                return (
                  <NavLink
                    key={tab.key}
                    to={tab.to}
                    aria-label={tab.label}
                    onClick={() => setOpenTabKey(null)}
                    className={cn(
                      "flex min-h-14 flex-col items-center justify-center gap-1 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-inset",
                      isActive ? "text-brand" : "text-ink-2",
                    )}
                  >
                    <span className="relative">
                      <tab.icon aria-hidden="true" className="h-5 w-5" />
                      {tab.to === "/inventory" && pendingCount > 0 ? (
                        <span
                          aria-label={`未確認 ${pendingCount} 件`}
                          className="font-data absolute -right-2.5 -top-1.5 inline-flex min-w-4 items-center justify-center rounded-full bg-brand px-1 text-[10px] font-semibold leading-4 text-on-brand"
                        >
                          {pendingCount}
                        </span>
                      ) : null}
                    </span>
                    <span aria-hidden="true" className="whitespace-nowrap">{tab.key === "dashboard" ? "ホーム" : tab.label}</span>
                  </NavLink>
                );
              }

              return (
                <button
                  key={tab.key}
                  type="button"
                  aria-expanded={openTabKey === tab.key}
                  onClick={() => setOpenTabKey((current) => (current === tab.key ? null : tab.key))}
                  className={cn(
                    "flex min-h-14 flex-col items-center justify-center gap-1 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-inset",
                    isActive || openTabKey === tab.key ? "text-brand" : "text-ink-2",
                  )}
                >
                  <tab.icon aria-hidden="true" className="h-5 w-5" />
                  {tab.label}
                </button>
              );
            })}
          </div>
          {openTabKey ? (
            <div className="absolute inset-x-3 bottom-[calc(100%+0.5rem)] grid gap-1 rounded-m bg-surface-1 p-2 shadow-elev-1">
              {mobileTabs
                .find((tab) => tab.key === openTabKey)
                ?.groupItems?.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setOpenTabKey(null)}
                    className={({ isActive }) =>
                      cn(
                        "flex items-center gap-2.5 rounded-[var(--radius-s)] px-3 py-2.5 text-sm font-medium transition",
                        isActive ? "bg-brand-selection text-brand" : "text-ink-2 hover:bg-surface-2",
                      )
                    }
                  >
                    <item.icon aria-hidden="true" className="h-4 w-4 shrink-0" />
                    {item.label}
                  </NavLink>
                ))}
            </div>
          ) : null}
        </nav>
      </div>
    </>
  );
}
