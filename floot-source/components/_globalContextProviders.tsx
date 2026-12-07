import { ReactNode, useEffect } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeModeProvider } from "../helpers/themeMode";
import { TooltipProvider } from "./Tooltip";
import { SonnerToaster } from "./SonnerToaster";
import { ScrollToHashElement } from "./ScrollToHashElement";
import { AuthProvider } from "../helpers/useAuth";
import { listenToPush } from "../helpers/pushClient";

   10	const PushListeners = () => {
   11	  useEffect(() => listenToPush(), []);
   12	  return null;
   13	};
   14	
   15	const queryClient = new QueryClient({
   16	  defaultOptions: {
   17	    queries: {
   18	      staleTime: 60 * 1000, // 1 minute “fresh” window
   19	    },
   20	  },
   21	});
   22	
   23	export const GlobalContextProviders = ({
   24	  children,
   25	}: {
   26	  children: ReactNode;
   27	}) => {
   28	  return (
   29	    <QueryClientProvider client={queryClient}>
   30	      <AuthProvider>
   31	      <ThemeModeProvider>
   32	        <ScrollToHashElement />
   33	        <PushListeners />
   34	        <TooltipProvider>
   35	          {children}
   36	          <SonnerToaster />
   37	        </TooltipProvider>
   38	      </ThemeModeProvider>
   39	      </AuthProvider>
   40	    </QueryClientProvider>
   41	  );
   42	};
   43