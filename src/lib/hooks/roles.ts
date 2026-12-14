import { IParams } from "@/lib/schema";
import useAxios from "./useAxios";
import { fetchDeactivatedRoles, fetchPermissionsByCategory, fetchRole, fetchRoles } from "@/lib/api/roles";

export function useUserRoles(customParams: IParams = {}) {
  const { data, loading, meta, queryFn } = useAxios<Role[], RoleMeta>({
    request: (config) => fetchRoles(config),
    params: customParams,
    dependencies: [...Object.values(customParams)],
  });

  return { roles: data, loading, revalidate: queryFn, meta };
}

export function useSingleUserRoles(id: string) {
  const { data, loading, queryFn } = useAxios<Role>({
    request: (config) => fetchRole(id, config),
    dependencies: [id],
    enabled: !!!id,
  });

  return { role: data, loading, revalidate: queryFn };
}

export function useDeactivatedUserRoles(customParams: IParams = {}) {
  const { data, loading, queryFn } = useAxios<Role[]>({
    request: (config) => fetchDeactivatedRoles(config),
    params: customParams,
    dependencies: [...Object.values(customParams)],
  });

  return { roles: data, loading, revalidate: queryFn };
}

export function useUserPermissionsByCategory({ search }: { search?: string }) {
  const { data, loading, queryFn } = useAxios<PermissionsByCategory>({
    request: (config) => fetchPermissionsByCategory(config),
    params: { category: true, search },
    dependencies: [search],
  });

  return { permissions: data, loading, revalidate: queryFn };
}

export interface Role {
  id: string;
  title: string;
  description: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
  companyId: string;
  permissions: Permission[];
  isApplicationRole: boolean;
}

export interface RoleMeta {
  total: 1;
  page: 1;
  limit: 10;
}

export interface Permission {
  id: string;
  title: string;
  action: string;
  description: string;
  category: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
}

export interface PermissionsByCategory {
  "ACCOUNT MANAGEMENT": Permission[];
  "DEBIT REQUESTS": Permission[];
  "PAYOUT MANAGEMENT": Permission[];
  "PAYOUT INQUIRY": Permission[];
  "TRANSACTION TRACKING": Permission[];
  "USER MANAGEMENT": Permission[];
  SETTINGS: Permission[];
}

// Function to transform permissions into PermissionsByCategory
export function transformPermissionsToCategory(
  permissions: Permission[]
): PermissionsByCategory {
  return permissions.reduce((acc, permission) => {
    const category = permission.category as keyof PermissionsByCategory;
    if (!acc[category]) {
      acc[category] = [];
    }
    acc[category].push(permission);
    return acc;
  }, {} as PermissionsByCategory);
}
