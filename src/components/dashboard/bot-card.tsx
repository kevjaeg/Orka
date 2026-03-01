"use client";

import Link from "next/link";
import {
  MessageSquare,
  Brain,
  Palette,
  BarChart3,
  BookOpen,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface BotCardProps {
  id: string;
  name: string;
  slug: string;
  isActive: boolean;
  messagesToday: number;
}

const quickLinks = [
  {
    href: (id: string) => `/dashboard/bots/${id}/knowledge`,
    label: "Wissen",
    icon: BookOpen,
  },
  {
    href: (id: string) => `/dashboard/bots/${id}/behavior`,
    label: "Verhalten",
    icon: Brain,
  },
  {
    href: (id: string) => `/dashboard/bots/${id}/widget`,
    label: "Widget",
    icon: Palette,
  },
  {
    href: (id: string) => `/dashboard/bots/${id}/analytics`,
    label: "Analytik",
    icon: BarChart3,
  },
] as const;

export function BotCard({
  id,
  name,
  slug,
  isActive,
  messagesToday,
}: BotCardProps) {
  return (
    <Card className="group transition-shadow hover:shadow-md">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <CardTitle className="text-lg">
              <Link
                href={`/dashboard/bots/${id}/knowledge`}
                className="hover:underline"
              >
                {name}
              </Link>
            </CardTitle>
            <Badge variant="secondary" className="font-mono text-xs">
              {slug}
            </Badge>
          </div>
          <Badge variant={isActive ? "default" : "outline"}>
            {isActive ? "Aktiv" : "Inaktiv"}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <MessageSquare className="h-4 w-4" />
          <span>{messagesToday} Nachrichten heute</span>
        </div>

        <div className="mt-4 flex gap-1">
          <TooltipProvider delayDuration={200}>
            {quickLinks.map((link) => {
              const Icon = link.icon;
              return (
                <Tooltip key={link.label}>
                  <TooltipTrigger asChild>
                    <Link
                      href={link.href(id)}
                      className="rounded-md p-2 text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
                    >
                      <Icon className="h-4 w-4" />
                    </Link>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>{link.label}</p>
                  </TooltipContent>
                </Tooltip>
              );
            })}
          </TooltipProvider>
        </div>
      </CardContent>
    </Card>
  );
}
