import { Navigate } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth-context";
import type { UserRole } from "@/lib/types";
import type { ReactNode } from "react";

export function AuthGuard({
  children,
  allowedRole,
}: {
  children: ReactNode;
  allowedRole?: UserRole;
}) {
  const { loading, user } = useAuth();

  if (loading) {
    return <div className="p-6 text-sm text-muted-foreground">Chargement de la session...</div>;
  }

  if (!user) {
    return <Navigate to="/login" />;
  }

  if (allowedRole && user.role !== allowedRole) {
    const redirect =
      user.role === "admin" ? "/admin" : user.role === "driver" ? "/driver" : "/client";
    return <Navigate to={redirect} />;
  }

  return <>{children}</>;
}
