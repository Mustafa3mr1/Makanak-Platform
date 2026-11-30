import { apiClient } from '@/shared/api/client';
import { apiFlags } from '@/shared/api/flags';
import type {
  AdminDashboardStatsDto,
  AdminOfferAuditItemDto,
  AdminOfferAuditItemDtoPagedResult,
  AdminPropertyItemDto,
  AdminPropertyItemDtoPagedResult,
  AdminUserItemDto,
  AdminUserItemDtoPagedResult,
  OfferStatus,
  PropertyStatus,
  UserType,
} from '@/shared/api/types';

export interface AdminUserQuery {
  role?: UserType;
  search?: string;
  page?: number;
  pageSize?: number;
}

export interface AdminPropertyQuery {
  status?: PropertyStatus;
  search?: string;
  page?: number;
  pageSize?: number;
}

export interface AdminOfferQuery {
  status?: OfferStatus;
  search?: string;
  page?: number;
  pageSize?: number;
}

const MOCK_USERS: AdminUserItemDto[] = [
  { publicId: 'usr-1', fullName: 'Dr. Tariq El-Masry', email: 'tariq.owner@makanak.com', userType: 'Owner', isActive: true, createdAt: '2026-10-12T09:00:00Z' },
  { publicId: 'usr-2', fullName: 'Layla Mansour', email: 'layla.owner@makanak.com', userType: 'Owner', isActive: true, createdAt: '2026-10-18T11:30:00Z' },
  { publicId: 'usr-3', fullName: 'Ahmed Hassan', email: 'ahmed.seeker@makanak.com', userType: 'Seeker', isActive: true, createdAt: '2026-11-01T14:20:00Z' },
  { publicId: 'usr-4', fullName: 'Nour El-Din', email: 'nour.seeker@makanak.com', userType: 'Seeker', isActive: false, createdAt: '2026-11-10T16:45:00Z' },
  { publicId: 'usr-5', fullName: 'Makanak Admin', email: 'admin@makanak.com', userType: 'Admin', isActive: true, createdAt: '2026-09-01T08:00:00Z' },
];

const MOCK_ADMIN_PROPERTIES: AdminPropertyItemDto[] = [
  { publicId: '7f9c2d1b-3a4e-4f81-9b12-58e1c6a23401', title: 'Modern Luxury Villa in New Cairo Palm Hills', city: 'New Cairo', listingType: 'Sale', propertyType: 'Villa', status: 'Available', price: 18500000, areaSqm: 420, ownerName: 'Dr. Tariq El-Masry', isHidden: false, createdAt: '2026-11-15T10:00:00Z' },
  { publicId: '8a1d3e2c-4b5f-5092-ac23-69f2d7b34502', title: 'Spacious Nile View Apartment in Zamalek', city: 'Cairo', listingType: 'Sale', propertyType: 'Apartment', status: 'Available', price: 9200000, areaSqm: 215, ownerName: 'Layla Mansour', isHidden: false, createdAt: '2026-11-18T13:15:00Z' },
  { publicId: '9b2e4f3d-5c6a-6103-bd34-70a3e8c45603', title: 'Elegant Duplex Penthouse in Sheikh Zayed', city: 'Sheikh Zayed', listingType: 'Rent', propertyType: 'Duplex', status: 'Sold', price: 42000, areaSqm: 280, ownerName: 'Eng. Karim Fouad', isHidden: false, createdAt: '2026-11-20T09:40:00Z' },
  { publicId: '2e5b7c6a-8f9d-9436-e067-03d6b1f78906', title: 'Sunny Garden Apartment in Degla Maadi', city: 'Cairo', listingType: 'Sale', propertyType: 'Apartment', status: 'Sold', price: 5400000, areaSqm: 165, ownerName: 'Mona Soliman', isHidden: true, createdAt: '2026-11-22T17:00:00Z' },
];

const MOCK_LOGS: AdminOfferAuditItemDto[] = [
  { publicId: 'log-1', action: 'Countered', actorName: 'Layla Mansour', actorRole: 'Owner', targetTitle: 'Spacious Nile View Apartment in Zamalek', price: 9000000, status: 'Countered', createdAt: '2026-11-26T09:30:00Z' },
  { publicId: 'log-2', action: 'Submitted', actorName: 'Ahmed Hassan', actorRole: 'Seeker', targetTitle: 'Modern Luxury Villa in New Cairo Palm Hills', price: 17500000, status: 'Pending', createdAt: '2026-11-27T15:45:00Z' },
  { publicId: 'log-3', action: 'Accepted', actorName: 'Eng. Karim Fouad', actorRole: 'Owner', targetTitle: 'Elegant Duplex Penthouse in Sheikh Zayed', price: 42000, status: 'Accepted', createdAt: '2026-11-23T11:00:00Z' },
  { publicId: 'log-4', action: 'Rejected', actorName: 'Mona Soliman', actorRole: 'Owner', targetTitle: 'Sunny Garden Apartment in Degla Maadi', price: 5100000, status: 'Rejected', createdAt: '2026-11-21T16:00:00Z' },
];

let usersStore = [...MOCK_USERS];
let propertiesStore = [...MOCK_ADMIN_PROPERTIES];

const paginate = <T,>(items: T[], page = 1, pageSize = 12) => {
  const totalCount = items.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  return {
    items: items.slice((safePage - 1) * pageSize, safePage * pageSize),
    page: safePage,
    pageSize,
    totalCount,
    totalPages,
  };
};

const matchesSearch = (haystack: string, search?: string) =>
  !search || haystack.toLowerCase().includes(search.trim().toLowerCase());

export interface AdminApi {
  getDashboardStats(): Promise<AdminDashboardStatsDto>;
  getUsers(params?: AdminUserQuery): Promise<AdminUserItemDtoPagedResult>;
  toggleUserStatus(publicId: string): Promise<AdminUserItemDto>;
  getProperties(params?: AdminPropertyQuery): Promise<AdminPropertyItemDtoPagedResult>;
  togglePropertyVisibility(publicId: string): Promise<AdminPropertyItemDto>;
  getAuditLogs(params?: AdminOfferQuery): Promise<AdminOfferAuditItemDtoPagedResult>;
}

export const httpAdminApi: AdminApi = {
  async getDashboardStats() {
    const res = await apiClient.get<AdminDashboardStatsDto>('/api/Admin/dashboard');
    return res.data;
  },
  async getUsers(params) {
    const res = await apiClient.get<AdminUserItemDtoPagedResult>('/api/Admin/users', { params });
    return res.data;
  },
  async toggleUserStatus(publicId: string) {
    const res = await apiClient.put<AdminUserItemDto>(`/api/Admin/users/${publicId}/toggle-status`);
    return res.data;
  },
  async getProperties(params) {
    const res = await apiClient.get<AdminPropertyItemDtoPagedResult>('/api/Admin/properties', { params });
    return res.data;
  },
  async togglePropertyVisibility(publicId: string) {
    const res = await apiClient.put<AdminPropertyItemDto>(`/api/Admin/properties/${publicId}/toggle-visibility`);
    return res.data;
  },
  async getAuditLogs(params) {
    const res = await apiClient.get<AdminOfferAuditItemDtoPagedResult>('/api/Admin/offers', { params });
    return res.data;
  },
};

export const mockAdminApi: AdminApi = {
  async getDashboardStats() {
    return {
      totalUsers: usersStore.length,
      activeListings: propertiesStore.filter((p) => p.status === 'Available' && !p.isHidden).length,
      totalOffers: MOCK_LOGS.length,
      completedDeals: MOCK_LOGS.filter((l) => l.status === 'Accepted').length,
    };
  },
  async getUsers(params) {
    const filtered = usersStore.filter(
      (u) => (!params?.role || u.userType === params.role) && matchesSearch(`${u.fullName} ${u.email}`, params?.search)
    );
    return paginate(filtered, params?.page, params?.pageSize);
  },
  async toggleUserStatus(publicId: string) {
    usersStore = usersStore.map((u) => (u.publicId === publicId ? { ...u, isActive: !u.isActive } : u));
    const updated = usersStore.find((u) => u.publicId === publicId);
    if (!updated) throw new Error('User not found');
    return updated;
  },
  async getProperties(params) {
    const filtered = propertiesStore.filter(
      (p) =>
        (!params?.status || p.status === params.status) &&
        matchesSearch(`${p.title} ${p.city} ${p.ownerName}`, params?.search)
    );
    return paginate(filtered, params?.page, params?.pageSize);
  },
  async togglePropertyVisibility(publicId: string) {
    propertiesStore = propertiesStore.map((p) => (p.publicId === publicId ? { ...p, isHidden: !p.isHidden } : p));
    const updated = propertiesStore.find((p) => p.publicId === publicId);
    if (!updated) throw new Error('Property not found');
    return updated;
  },
  async getAuditLogs(params) {
    const filtered = MOCK_LOGS.filter(
      (l) =>
        (!params?.status || l.status === params.status) &&
        matchesSearch(`${l.targetTitle} ${l.actorName}`, params?.search)
    );
    return paginate(filtered, params?.page, params?.pageSize);
  },
};

export const adminApi: AdminApi = {
  getDashboardStats: () => (apiFlags.useMockAdmin ? mockAdminApi.getDashboardStats() : httpAdminApi.getDashboardStats()),
  getUsers: (params) => (apiFlags.useMockAdmin ? mockAdminApi.getUsers(params) : httpAdminApi.getUsers(params)),
  toggleUserStatus: (id) => (apiFlags.useMockAdmin ? mockAdminApi.toggleUserStatus(id) : httpAdminApi.toggleUserStatus(id)),
  getProperties: (params) => (apiFlags.useMockAdmin ? mockAdminApi.getProperties(params) : httpAdminApi.getProperties(params)),
  togglePropertyVisibility: (id) => (apiFlags.useMockAdmin ? mockAdminApi.togglePropertyVisibility(id) : httpAdminApi.togglePropertyVisibility(id)),
  getAuditLogs: (params) => (apiFlags.useMockAdmin ? mockAdminApi.getAuditLogs(params) : httpAdminApi.getAuditLogs(params)),
};
