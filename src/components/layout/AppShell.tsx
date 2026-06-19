import { Link, Outlet, useLocation } from "react-router-dom";
import { BoxSelect, HardDrive, Server } from "lucide-react";
import { useStorage } from "@/context/StorageContext";
import { Badge } from "@/components/ui/badge";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { VantaBackground } from "@/components/layout/VantaBackground";
import { cn } from "@/lib/utils";

export function AppShell() {
  const { mode } = useStorage();
  const location = useLocation();
  const isAnnotatePage = /\/documents\/\d+/.test(location.pathname);
  const showVanta = !isAnnotatePage;

  return (
    <div className="relative flex min-h-screen flex-col text-foreground">
      {showVanta && <VantaBackground />}
      <header className="sticky top-0 z-50 border-b border-border bg-background/95 backdrop-blur-sm">
        <div className="mx-auto flex h-14 max-w-[1600px] items-center justify-between px-4 sm:px-6">
          <Link to="/" className="group flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm transition-transform group-hover:scale-105">
              <BoxSelect className="h-4 w-4" />
            </div>
            <div>
              <span className="font-display text-base font-bold tracking-tight">
                TableBBox
              </span>
              <span className="ml-2 hidden text-xs text-muted-foreground sm:inline">
                Table bounding box annotation
              </span>
            </div>
          </Link>
          <div className="flex items-center gap-1 sm:gap-2">
            <ThemeToggle />
            {mode && (
              <Badge variant="secondary" className="gap-1.5 font-normal">
                {mode === "local" ? (
                  <>
                    <HardDrive className="h-3 w-3" />
                    Local storage
                  </>
                ) : (
                  <>
                    <Server className="h-3 w-3" />
                    Server mode
                  </>
                )}
              </Badge>
            )}
          </div>
        </div>
      </header>
      <main className={cn("relative z-10 flex-1", isAnnotatePage && "bg-background")}>
        <Outlet />
      </main>
      {showVanta && <SiteFooter />}
    </div>
  );
}
