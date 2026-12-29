"use client";

import { createContext, useContext } from "react";
import { buildAdminHref } from "@/lib/config/admin-href";

const AdminBasePathContext = createContext<string>("");

export function AdminBasePathProvider({
  basePath,
  children,
}: {
  basePath: string;
  children: React.ReactNode;
}) {
  return (
    <AdminBasePathContext.Provider value={basePath}>
      {children}
    </AdminBasePathContext.Provider>
  );
}

export function useAdminBasePath(override?: string): string {
  const fromContext = useContext(AdminBasePathContext);
  return override ?? fromContext;
}

export function useAdminHref(override?: string) {
  const basePath = useAdminBasePath(override);
  return (subpath = "") => buildAdminHref(basePath, subpath);
}
