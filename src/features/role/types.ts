export type StatusRole = "ACTIVE" | "INACTIVE";
export type StatusPermission = "ACTIVE" | "INACTIVE";

export interface PermissionItem {
  uuid: string;
  namaPermission: string;
  deskripsi?: string | null;
  statusPermission?: StatusPermission;
}

export interface RoleDetailItem {
  uuid: string;
  namaRole: string;
  deskripsi?: string | null;
  statusRole: StatusRole;
  insert_at?: string;
  update_at?: string;
  jumlahAkun: number;
  permissions: PermissionItem[];
}

export interface RolesListResponse {
  result: RoleDetailItem[];
  pagination: {
    currentPage: number;
    pageSize: number;
    total: number;
  };
}

export interface CreateRolePayload {
  nama: string;
  deskripsi?: string;
  permissionUuids?: string[];
}

export interface UpdateRolePayload {
  uuid: string;
  nama?: string;
  deskripsi?: string;
  status?: StatusRole;
  permissionUuids?: string[];
}
