"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useTranslations } from "next-intl";

import { DashboardCustomizeToolbar } from "@/features/dashboard/components/dashboard-customize-toolbar";
import { DashboardGreeting } from "@/features/dashboard/components/dashboard-greeting";
import { DashboardWidgetRenderer } from "@/features/dashboard/components/dashboard-widget-renderer";
import { useDashboardLayout } from "@/features/dashboard/hooks/use-dashboard-layout";
import { useRole } from "@/features/auth/context/role-context";
import { fadeIn } from "@/lib/motion/presets";

function DashboardPage() {
  const tCustomize = useTranslations("dashboard.customize");
  const prefersReducedMotion = useReducedMotion();
  const { role } = useRole();
  const {
    layout,
    widgetRows,
    customizeWidgetRows,
    isCustomizing,
    setIsCustomizing,
    toggleWidget,
    moveWidget,
    resetLayout,
    isWidgetVisible,
  } = useDashboardLayout();

  if (!role) {
    return null;
  }

  return (
    <motion.div
      className="space-y-6"
      initial={prefersReducedMotion ? false : "initial"}
      animate={prefersReducedMotion ? undefined : "animate"}
      variants={fadeIn}
    >
      <DashboardGreeting />

      <DashboardCustomizeToolbar
        role={role}
        order={layout.order}
        isCustomizing={isCustomizing}
        isWidgetVisible={isWidgetVisible}
        onToggleCustomize={() => setIsCustomizing((value) => !value)}
        onToggleWidget={toggleWidget}
        onMoveWidget={moveWidget}
        onReset={resetLayout}
      />

      <AnimatePresence mode="popLayout">
        {(isCustomizing ? customizeWidgetRows : widgetRows).map((row) => (
          <motion.section
            key={row.widgets.join("-")}
            layout
            className={
              row.widgets.length > 1
                ? "grid grid-cols-1 gap-5 lg:grid-cols-2"
                : "grid grid-cols-1 gap-5"
            }
            initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
            animate={prefersReducedMotion ? undefined : { opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
          >
            {row.widgets.map((widgetId) => (
              <DashboardWidgetRenderer
                key={widgetId}
                role={role}
                widgetId={widgetId}
                dimmed={isCustomizing && !isWidgetVisible(widgetId)}
              />
            ))}
          </motion.section>
        ))}
      </AnimatePresence>

      {isCustomizing ? (
        <motion.p
          className="text-center text-xs text-muted-foreground"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          {tCustomize("hiddenHint")}
        </motion.p>
      ) : null}
    </motion.div>
  );
}

export { DashboardPage };
