import { QueryClient, QueryFunction } from "@tanstack/react-query";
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
 * Usage: apiRequest("GET", "/api/dashboard/summary")
 * It will send cookies thanks to the axios instance (withCredentials: true).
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

async function throwIfResNotOk(res: Response) {
  if (!res.ok) {
    const text = (await res.text()) || res.statusText;
    throw new Error(`${res.status}: ${text}`);
  }
}

export async function apiRequest(
  method: string,
  url: string,
  data?: unknown | undefined,
): Promise<Response> {
  const res = await fetch("http://localhost:5000/api/auth/user", {
    method: "GET",
    credentials: "include", // <---- REQUIRED for cookies to persist
  });

  await throwIfResNotOk(res);
  return res;
}

type UnauthorizedBehavior = "returnNull" | "throw";
export const getQueryFn: <T>(options: {
  on401: UnauthorizedBehavior;
}) => QueryFunction<T> =
  ({ on401: unauthorizedBehavior }) =>
  async ({ queryKey }) => {
    const res = await fetch(queryKey.join("/") as string, {
      credentials: "include",
    });

    if (unauthorizedBehavior === "returnNull" && res.status === 401) {
      return null;
    }

    await throwIfResNotOk(res);
    return await res.json();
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
