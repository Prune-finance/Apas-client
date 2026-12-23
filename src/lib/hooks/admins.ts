/* eslint-disable react-hooks/exhaustive-deps */
// import axios from "axios";
import { useState, useEffect, useMemo } from "react";
import { IParams } from "@/lib/schema";
import { Permission, Role } from "./roles";
import { sanitizedQueryParams, sanitizeURL } from "../utils";
import useAxios from "./useAxios";
import { fetchAdmin, fetchAdmins, fetchBusinessUser, fetchBusinessUsers, fetchTeamUsers } from "@/lib/api/admins";


export function useAdmins(customParams: IParams = {}) {
  const [users, setUsers] = useState<AdminData[]>([]);
  const [meta, setMeta] = useState<{ total: number }>();

  const [loading, setLoading] = useState(true);

  const params = sanitizeURL(customParams as Record<string, string>);

  async function fetchUsers() {
    setLoading(true);
    try {
      const { data } = await fetchAdmins(params);

      console.log(data);

      setUsers(data.data);
      setMeta(data.meta);
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  }

  const revalidate = () => fetchUsers();

  useEffect(() => {
    fetchUsers();

    return () => {
      // Any cleanup code can go here
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);

  return { loading, users, revalidate, meta };
}

export function useSingleAdmin(id: string) {
  const [user, setUser] = useState<AdminData>();

  const [loading, setLoading] = useState(true);

  async function fetchUsers() {
    setLoading(true);
    try {
      const { data } = await fetchAdmin(id);

      setUser(data.data);
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  }

  const revalidate = () => fetchUsers();

  useEffect(() => {
    fetchUsers();

    return () => {
      // Any cleanup code can go here
    };
  }, []);

  return { loading, user, revalidate };
}

export function useBusinessUsers(customParams: IParams = {}, id: string) {
  const [users, setUsers] = useState<AdminData[]>([]);
  const [meta, setMeta] = useState<{ total: number }>();

  const [loading, setLoading] = useState(true);

  const params = sanitizeURL(customParams);

  async function fetchUsers() {
    // const params = new URLSearchParams(obj as Record<string, string>);

    setLoading(true);
    try {
      const { data } = await fetchBusinessUsers(id, params);

      setUsers(data.data);
      setMeta(data.meta);
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  }

  const revalidate = () => fetchUsers();

  useEffect(() => {
    fetchUsers();

    return () => {
      // Any cleanup code can go here
    };
  }, [params]);

  return { loading, users, revalidate, meta };
}

export function useSingleBusinessUser(businessId: string, userId: string) {
  const [user, setUser] = useState<AdminData>();

  const [loading, setLoading] = useState(true);

  async function fetchUsers() {
    setLoading(true);
    try {
      const { data } = await fetchBusinessUser(businessId, userId);

      setUser(data.data);
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  }

  const revalidate = () => fetchUsers();

  useEffect(() => {
    fetchUsers();

    return () => {
      // Any cleanup code can go here
    };
  }, []);

  return { loading, user, revalidate };
}

export function useUsers(customParams: IParams = {}) {
  const {
    data,
    meta,
    loading,
    queryFn: revalidate,
  } = useAxios<AdminData[], { total: number }>({
    request: (config) => fetchTeamUsers(config),
    params: sanitizedQueryParams(customParams),
    dependencies: [sanitizeURL(customParams)],
  });

  return { loading, users: data || [], revalidate, meta };
}

export interface AdminData {
  id: string;
  email: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: null;
  firstName: string;
  lastName: string;
  lastLogin: Date | null;
  lastLogIn: Date | null;
  status: "ACTIVE" | "INACTIVE" | "INVITE_PENDING";
  role: "USER" | "INITIATOR";
  roles: Role[];
  permissions: Permission[];
  company?: { name: string; id: string };
  companyId?: string;
}

export interface UserData {
  id: string;
  email: string;
  createdAt?: Date | string;
  updatedAt?: Date | string;
  deletedAt?: null;
  firstName?: string;
  lastName?: string;
  lastLogin?: Date | string | null;
  lastLogIn?: Date | string | null;
  lastLoginAt?: string | null;
  status?: string;
  role?: string;
  roles?: string[];
  permissions?: string[];
  privileges?: string[];
  company?: { name: string; id: string };
  companyId?: string;
  /** /auth/me: the business's plan tier, e.g. { key: "TIER_1", name: "Tier 1" } */
  tier?: { key: string; name: string } | null;
  fullName?: string | null;
  avatarUrl?: string | null;
  timezone?: string | null;
  dateFormat?: string | null;
  twoFactorEnabled?: boolean;
  /** /auth/me: when the password last changed */
  passwordChangedAt?: string | null;
  // onboarding-specific fields
  reference?: string;
  businessName?: string;
  contactName?: string;
  questionnaireReference?: string;
  lastCompletedSection?: number;
  submittedAt?: string | null;
}
