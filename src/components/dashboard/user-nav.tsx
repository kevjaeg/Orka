"use client";

import { useSession } from "@/lib/auth-client";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

/**
 * User profile section displayed in the sidebar.
 * Shows user avatar with initials and email.
 */
export function UserNav() {
  const { data: session } = useSession();
  const user = session?.user;

  const initials = user?.name
    ? user.name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2)
    : user?.email?.slice(0, 2).toUpperCase() ?? "??";

  return (
    <div className="flex items-center gap-3 px-3 py-2">
      <Avatar className="h-8 w-8">
        <AvatarFallback className="text-xs">{initials}</AvatarFallback>
      </Avatar>
      <div className="flex flex-col overflow-hidden">
        <span className="truncate text-sm font-medium">
          {user?.name ?? "Benutzer"}
        </span>
        <span className="truncate text-xs text-muted-foreground">
          {user?.email ?? ""}
        </span>
      </div>
    </div>
  );
}
