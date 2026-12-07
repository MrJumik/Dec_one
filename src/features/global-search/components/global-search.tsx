"use client";

import { useCallback, useEffect, useState } from "react";
import { SearchIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import { IconButton } from "@/components/ui/icon-button";
import { SearchDialog } from "@/features/global-search/components/search-dialog";
import { SearchInput } from "@/features/global-search/components/search-input";
import { cn } from "@/lib/utils";

interface GlobalSearchProps {
  className?: string;
}

interface GlobalSearchIconButtonProps {
  className?: string;
}

function useGlobalSearchDialog() {
  const [open, setOpen] = useState(false);

  const handleOpen = useCallback(() => {
    setOpen(true);
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isEditable =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.isContentEditable;

      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen(true);
        return;
      }

      if (event.key === "Escape" && open) {
        event.preventDefault();
        setOpen(false);
        return;
      }

      if (
        event.key === "/" &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey &&
        !isEditable
      ) {
        event.preventDefault();
        setOpen(true);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open]);

  return { open, setOpen, handleOpen };
}

function GlobalSearch({ className }: GlobalSearchProps) {
  const { open, setOpen, handleOpen } = useGlobalSearchDialog();

  return (
    <>
      <SearchInput variant="trigger" onClick={handleOpen} className={cn(className)} />
      <SearchDialog open={open} onOpenChange={setOpen} />
    </>
  );
}

function GlobalSearchIconButton({ className }: GlobalSearchIconButtonProps) {
  const tCommon = useTranslations("common");
  const { open, setOpen, handleOpen } = useGlobalSearchDialog();

  return (
    <>
      <IconButton
        variant="ghost"
        aria-label={tCommon("aria.globalSearch")}
        className={cn("size-10 rounded-xl text-muted-foreground hover:bg-muted/60 hover:text-foreground", className)}
        onClick={handleOpen}
      >
        <SearchIcon className="size-[18px]" aria-hidden />
      </IconButton>
      <SearchDialog open={open} onOpenChange={setOpen} />
    </>
  );
}

export { GlobalSearch, GlobalSearchIconButton };
