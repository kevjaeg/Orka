import { Separator } from "@/components/ui/separator";
import { SidebarNav } from "@/components/dashboard/sidebar-nav";
import { UserNav } from "@/components/dashboard/user-nav";
import { MobileSidebar } from "@/components/dashboard/mobile-sidebar";

/**
 * Dashboard layout with persistent desktop sidebar and mobile sheet sidebar.
 *
 * Desktop (lg+): persistent sidebar on the left, main content on the right.
 * Mobile (<lg): hamburger button opens a Sheet overlay.
 */
export default function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="flex min-h-screen">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:border-r lg:bg-sidebar">
        <div className="flex h-14 items-center px-6">
          <span className="text-lg font-bold">Orka</span>
        </div>
        <Separator />
        <div className="px-4 py-2">
          <UserNav />
        </div>
        <Separator />
        <div className="flex flex-1 flex-col px-4 py-4">
          <SidebarNav />
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col">
        {/* Mobile Header */}
        <header className="flex h-14 items-center gap-4 border-b px-4 lg:hidden">
          <MobileSidebar />
          <span className="text-lg font-bold">Orka</span>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-6">{children}</main>
      </div>
    </div>
  );
}
