import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";

export const getRouter = () => {
  // One client per request: a module-level QueryClient leaks cached data between SSR requests.
  const queryClient = new QueryClient();

  const router = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    // Lets Query own freshness; set caching defaults on the QueryClient, not the router.
    defaultPreloadStaleTime: 0,
    // Plain query strings: share links are pasted into chats and must read ?v=ID&s=133 as-is,
    // without JSON coercion turning a video ID into a number.
    parseSearch: (searchStr) =>
      Object.fromEntries(new URLSearchParams(searchStr.replace(/^\?/, ""))),
    stringifySearch: (search) => {
      const params = new URLSearchParams();
      for (const [key, value] of Object.entries(search)) {
        if (value !== undefined && value !== null) params.set(key, String(value));
      }
      const out = params.toString();
      return out ? `?${out}` : "";
    },
  });

  return router;
};
