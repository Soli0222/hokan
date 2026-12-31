import type { DashboardResponse } from "@hokan/shared";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { apiFetch } from "../lib/api";
import { DashboardPage } from "./dashboard";

vi.mock("../lib/api", () => ({ apiFetch: vi.fn() }));

const emptyDashboard: DashboardResponse = {
  ownedCount: 0,
  ownedPurchaseTotal: 0,
  ownedEstimatedResaleTotal: 0,
  ownedEffectiveCostTotal: 0,
  dormantCount: 0,
  dormantPurchaseTotal: 0,
  dormantEstimatedResaleTotal: 0,
  heldOver180DaysCount: 0,
  categories: [],
};

function renderDashboard(data: DashboardResponse) {
  vi.mocked(apiFetch).mockResolvedValue(data);
  render(
    <MemoryRouter>
      <Routes>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/inventory" element={<h1>棚卸し画面</h1>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("DashboardPage", () => {
  it("opens inventory directly from the pending count and links each category to the item filter", async () => {
    renderDashboard({
      ...emptyDashboard,
      ownedCount: 3,
      heldOver180DaysCount: 2,
      dormantCount: 1,
      categories: [{ category: "audio", ownedCount: 3, purchaseTotal: 12000, estimatedResaleTotal: 6000 }],
    });

    const ledger = await screen.findByRole("table", { name: "カテゴリ別集計" });
    expect(within(ledger).getByRole("link", { name: "オーディオ" })).toHaveAttribute("href", "/items?category=audio");
    const inventory = screen.getByRole("link", { name: /棚卸し対象.*2 件/ });
    fireEvent.click(inventory);
    expect(await screen.findByRole("heading", { name: "棚卸し画面" })).toBeVisible();
  });

  it("retains an inventory link at zero and offers registration when no items are owned", async () => {
    renderDashboard(emptyDashboard);

    expect(await screen.findByRole("link", { name: /棚卸し対象.*0 件/ })).toHaveAttribute("href", "/inventory");
    expect(screen.getByRole("link", { name: "登録する" })).toHaveAttribute("href", "/items/new");
  });
});
