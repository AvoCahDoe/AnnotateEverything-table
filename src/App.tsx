import { BrowserRouter, Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Analytics } from "@vercel/analytics/react";
import { Toaster } from "sonner";
import { StorageProvider, useStorage } from "@/context/StorageContext";
import { ThemeProvider, useTheme } from "@/context/ThemeContext";
import { AppShell } from "@/components/layout/AppShell";
import { ProjectsPage } from "@/pages/ProjectsPage";
import { ProjectPage } from "@/pages/ProjectPage";
import { AnnotatePage } from "@/pages/AnnotatePage";
import { Skeleton } from "@/components/ui/skeleton";
import { TooltipProvider } from "@/components/ui/tooltip";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
    },
  },
});

function AppRoutes() {
  const { loading } = useStorage();

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background">
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-lg font-bold text-primary-foreground shadow-sm">
          A
        </div>
        <Skeleton className="h-4 w-40" />
        <p className="text-sm text-muted-foreground">Initializing…</p>
      </div>
    );
  }

  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<ProjectsPage />} />
        <Route path="projects/:projectId" element={<ProjectPage />} />
        <Route
          path="projects/:projectId/documents/:documentId"
          element={<AnnotatePage />}
        />
      </Route>
    </Routes>
  );
}

function ThemedToaster() {
  const { theme } = useTheme();
  return <Toaster position="bottom-right" richColors theme={theme} />;
}

export default function App() {
  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <StorageProvider>
          <TooltipProvider delayDuration={300}>
            <BrowserRouter>
              <AppRoutes />
            </BrowserRouter>
            <Analytics />
            <ThemedToaster />
          </TooltipProvider>
        </StorageProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}
