import type { ReactNode } from "react";
import { can, type Action, type Resource } from "~/lib/permissions";
import { useUser } from "~/lib/user-context";

type PermissionProps = {
  children: ReactNode;
  resource: Resource;
  action: Action;
  ownerId?: string;
  className?: string;
  fallback?: ReactNode;
};

/**
 * Declaratively hides UI when the current context user lacks permission.
 * Server actions/services must still enforce the same rules.
 */
export function Permission({
  children,
  resource,
  action,
  ownerId,
  className,
  fallback = null,
}: PermissionProps) {
  const user = useUser();
  if (!can(user, resource, action, ownerId)) {
    return fallback ? <>{fallback}</> : null;
  }

  return className ? <div className={className}>{children}</div> : <>{children}</>;
}
