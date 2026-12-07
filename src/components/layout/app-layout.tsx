"use client";

import { ContentContainer } from "@/components/layout/content-container";
import { Sidebar, SIDEBAR_COLLAPSED_WIDTH, SIDEBAR_WIDTH } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";
import { WorkflowProvider } from "@/features/workflow/components/workflow-provider";
import { useMediaQuery } from "@/hooks/use-media-query";

interface AppLayoutProps {
  children: React.ReactNode;
}

function AppLayout({ children }: AppLayoutProps) {
  const isMobile = useMediaQuery("(max-width: 767px)");
  const isTablet = useMediaQuery("(min-width: 768px) and (max-width: 1023px)");

  const sidebarOffset = isMobile
    ? 0
    : isTablet
      ? SIDEBAR_COLLAPSED_WIDTH
      : SIDEBAR_WIDTH;

  return (
    <WorkflowProvider>
      <div className="min-h-screen bg-background">
        <Sidebar />

        <div
          className="flex min-h-screen flex-col transition-[margin-left] duration-200 ease-out"
          style={{ marginLeft: isMobile ? undefined : sidebarOffset }}
        >
          <Topbar />
          <ContentContainer>{children}</ContentContainer>
        </div>
      </div>
    </WorkflowProvider>
  );
}

export { AppLayout };
