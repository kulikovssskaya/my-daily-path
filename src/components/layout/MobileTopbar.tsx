"use client";

import { Menu } from "lucide-react";
import { APP_NAME } from "@/config/nav";
import { useUIStore } from "@/stores/uiStore";
import { Button } from "@/components/ui/button";

export function MobileTopbar() {
  const openMobileNav = useUIStore((s) => s.openMobileNav);

  return (
    <header className="sticky top-0 z-30 flex h-12 items-center gap-2 px-2 md:hidden">
      <Button
        variant="ghost"
        size="icon"
        aria-label="Open menu"
        onClick={openMobileNav}
      >
        <Menu />
      </Button>
      <span className="text-sm font-semibold">{APP_NAME}</span>
    </header>
  );
}
