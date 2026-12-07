import { describe, expect, it } from "vitest";

import {
  getDefaultDashboardLayout,
  getVisibleWidgetOrder,
  moveWidgetInOrder,
} from "./dashboard-layout";

describe("dashboard layout utilities", () => {
  it("moves a widget one position up", () => {
    const order = ["quick-actions", "todays-tasks", "my-pipeline"] as const;

    expect(moveWidgetInOrder([...order], "my-pipeline", "up")).toEqual([
      "quick-actions",
      "my-pipeline",
      "todays-tasks",
    ]);
  });

  it("moves a widget one position down", () => {
    const order = ["quick-actions", "todays-tasks", "my-pipeline"] as const;

    expect(moveWidgetInOrder([...order], "quick-actions", "down")).toEqual([
      "todays-tasks",
      "quick-actions",
      "my-pipeline",
    ]);
  });

  it("keeps the order unchanged at the boundaries", () => {
    const order = ["quick-actions", "todays-tasks"] as const;

    expect(moveWidgetInOrder([...order], "quick-actions", "up")).toEqual(order);
    expect(moveWidgetInOrder([...order], "todays-tasks", "down")).toEqual(order);
  });

  it("preserves hidden widgets in the saved order when rendering visible widgets", () => {
    const layout = getDefaultDashboardLayout("recruiter");
    const firstVisible = getVisibleWidgetOrder(layout, "recruiter")[0];

    expect(firstVisible).toBeDefined();
    if (!firstVisible) {
      return;
    }

    const secondVisible = getVisibleWidgetOrder(layout, "recruiter")[1];
    expect(secondVisible).toBeDefined();
    if (!secondVisible) {
      return;
    }

    const nextOrder = moveWidgetInOrder(layout.order, secondVisible, "up");
    const reordered = { ...layout, order: nextOrder };

    expect(getVisibleWidgetOrder(reordered, "recruiter")[0]).toBe(secondVisible);
    expect(getVisibleWidgetOrder(reordered, "recruiter")).toHaveLength(
      getVisibleWidgetOrder(layout, "recruiter").length
    );
  });
});
