import { QueryClient, QueryFunction, QueryKey } from "@tanstack/react-query";
import api from "./api";

export interface ApiError extends Error {
  status?: number;
  data?: any;
}

function toApiError(err: any): ApiError {
  const e = new Error(err?.message || "API error") as ApiError;
  e.status = err?.response?.status;
  e.data = err?.response?.data;
  return e;
}

/**
 * Generic API request helper used across the client.
 * It uses the axios instance (withCredentials) so cookies are sent.
 */
export async function apiRequest<T = any>(method: string, url: string, body?: any): Promise<T> {
  try {
    const resp = await api.request<T>({
      method,
      url,
      data: body,
    });
    return resp.data;
  } catch (err) {
    throw toApiError(err);
  }
}

type UnauthorizedBehavior = "returnNull" | "throw";

export const getQueryFn: <T>(options: {
  on401: UnauthorizedBehavior;
}) => QueryFunction<T> =
  ({ on401: unauthorizedBehavior }) =>
  async <T>({ queryKey }: { queryKey: QueryKey }) => {
    // Build URL from queryKey (preserves previous behavior)
    const url = (Array.isArray(queryKey) ? queryKey.join("/") : String(queryKey)).replace(/\/{2,}/g, "/");

    try {
      const resp = await api.get(url);
      return resp.data as T;
    } catch (err: any) {
      const status = err?.response?.status;
      if (status === 401 && unauthorizedBehavior === "returnNull") {
        return null as unknown as T;
      }
      throw toApiError(err);
    }
  };

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      queryFn: getQueryFn({ on401: "throw" }),
      refetchInterval: false,
      refetchOnWindowFocus: false,
      staleTime: Infinity,
      retry: false,
    },
    mutations: {
      retry: false,
    },
  },
});
