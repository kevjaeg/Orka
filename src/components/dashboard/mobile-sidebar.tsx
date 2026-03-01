"use client";

import { useState } from "react";
import { Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Separator } from "@/components/ui/separator";
import { SidebarNav } from "./sidebar-nav";
import { UserNav } from "./user-nav";

/**
 * Mobile sidebar using shadcn Sheet component.
 * Slides in from the left on smaller screens.
 */
export function MobileSidebar() {
  const [open, setOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="lg:hidden">
          <Menu className="h-5 w-5" />
          <span className="sr-only">Navigation öffnen</span>
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-64 p-0">
        <SheetHeader className="px-4 py-4">
          <SheetTitle className="text-left text-lg font-bold">Orka</SheetTitle>
        </SheetHeader>
        <div className="flex flex-col h-[calc(100%-4rem)]">
          <div className="px-4">
            <UserNav />
          </div>
          <Separator className="my-2" />
          <div className="flex-1 px-4 py-2">
            <SidebarNav onNavigate={() => setOpen(false)} />
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
