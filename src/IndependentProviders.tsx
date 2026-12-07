import type { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AuthProvider } from "../floot-source/helpers/useAuth";
import { ThemeModeProvider } from "../floot-source/helpers/themeMode";
import { TooltipProvider } from "../floot-source/components/Tooltip";
import { SonnerToaster } from "../floot-source/components/SonnerToaster";
import { ScrollToHashElement } from "../floot-source/components/ScrollToHashElement";

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 60_000, retry: 1 } },
});

export function IndependentProviders({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <ThemeModeProvider>
          <ScrollToHashElement />
          <TooltipProvider>
            {children}
            <SonnerToaster />
          </TooltipProvider>
        </ThemeModeProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}
