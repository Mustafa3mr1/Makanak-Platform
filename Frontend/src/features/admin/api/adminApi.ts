import { apiClient } from '@/shared/api/client';
import { apiFlags } from '@/shared/api/flags';
import type { ListingType, OfferStatus, PropertyStatus, PropertyType, UserType } from '@/shared/api/types';

export interface AdminDashboardStats {
  totalUsers: number;
  activeListings: number;
  totalOffers: number;
  completedDeals: number;
}

export interface AdminUserItem {
  publicId: string;
  fullName: string;
  email: string;
  userType: UserType;
  isActive: boolean;
  createdAt: string;
}

export interface AdminPropertyItem {
  publicId: string;
  title: string;
  city: string;
  listingType: ListingType;
  propertyType: PropertyType;
  status: PropertyStatus;
  price: number;
  areaSqm: number;
  ownerName: string;
  isHidden: boolean;
  createdAt: string;
}

export interface AdminAuditLogItem {
  id: string;
  action: string;
  actorName: string;
  actorRole: UserType;
  targetTitle: string;
  price?: number | null;
  status: OfferStatus;
  createdAt: string;
}

const MOCK_USERS: AdminUserItem[] = [
  { publicId: 'usr-1', fullName: 'Dr. Tariq El-Masry', email: 'tariq.owner@makanak.com', userType: 'Owner', isActive: true, createdAt: '2026-10-12T09:00:00Z' },
  { publicId: 'usr-2', fullName: 'Layla Mansour', email: 'layla.owner@makanak.com', userType: 'Owner', isActive: true, createdAt: '2026-10-18T11:30:00Z' },
  { publicId: 'usr-3', fullName: 'Ahmed Hassan', email: 'ahmed.seeker@makanak.com', userType: 'Seeker', isActive: true, createdAt: '2026-11-01T14:20:00Z' },
  { publicId: 'usr-4', fullName: 'Nour El-Din', email: 'nour.seeker@makanak.com', userType: 'Seeker', isActive: false, createdAt: '2026-11-10T16:45:00Z' },
  { publicId: 'usr-5', fullName: 'Makanak Admin', email: 'admin@makanak.com', userType: 'Admin', isActive: true, createdAt: '2026-09-01T08:00:00Z' },
];

const MOCK_ADMIN_PROPERTIES: AdminPropertyItem[] = [
  { publicId: '7f9c2d1b-3a4e-4f81-9b12-58e1c6a23401', title: 'Modern Luxury Villa in New Cairo Palm Hills', city: 'New Cairo', listingType: 'Sale', propertyType: 'Villa', status: 'Available', price: 18500000, areaSqm: 420, ownerName: 'Dr. Tariq El-Masry', isHidden: false, createdAt: '2026-11-15T10:00:00Z' },
  { publicId: '8a1d3e2c-4b5f-5092-ac23-69f2d7b34502', title: 'Spacious Nile View Apartment in Zamalek', city: 'Cairo', listingType: 'Sale', propertyType: 'Apartment', status: 'Available', price: 9200000, areaSqm: 215, ownerName: 'Layla Mansour', isHidden: false, createdAt: '2026-11-18T13:15:00Z' },
  { publicId: '9b2e4f3d-5c6a-6103-bd34-70a3e8c45603', title: 'Elegant Duplex Penthouse in Sheikh Zayed', city: 'Sheikh Zayed', listingType: 'Rent', propertyType: 'Duplex', status: 'Sold', price: 42000, areaSqm: 280, ownerName: 'Eng. Karim Fouad', isHidden: false, createdAt: '2026-11-20T09:40:00Z' },
  { publicId: '2e5b7c6a-8f9d-9436-e067-03d6b1f78906', title: 'Sunny Garden Apartment in Degla Maadi', city: 'Cairo', listingType: 'Sale', propertyType: 'Apartment', status: 'Sold', price: 5400000, areaSqm: 165, ownerName: 'Mona Soliman', isHidden: true, createdAt: '2026-11-22T17:00:00Z' },
];

const MOCK_LOGS: AdminAuditLogItem[] = [
  { id: 'log-1', action: 'Countered', actorName: 'Layla Mansour', actorRole: 'Owner', targetTitle: 'Spacious Nile View Apartment in Zamalek', price: 9000000, status: 'Countered', createdAt: '2026-11-26T09:30:00Z' },
  { id: 'log-2', action: 'Submitted', actorName: 'Ahmed Hassan', actorRole: 'Seeker', targetTitle: 'Modern Luxury Villa in New Cairo Palm Hills', price: 17500000, status: 'Pending', createdAt: '2026-11-27T15:45:00Z' },
  { id: 'log-3', action: 'Accepted', actorName: 'Eng. Karim Fouad', actorRole: 'Owner', targetTitle: 'Elegant Duplex Penthouse in Sheikh Zayed', price: 42000, status: 'Accepted', createdAt: '2026-11-23T11:00:00Z' },
  { id: 'log-4', action: 'Rejected', actorName: 'Mona Soliman', actorRole: 'Owner', targetTitle: 'Sunny Garden Apartment in Degla Maadi', price: 5100000, status: 'Rejected', createdAt: '2026-11-21T16:00:00Z' },
];

let usersStore = [...MOCK_USERS];
let propertiesStore = [...MOCK_ADMIN_PROPERTIES];

export interface AdminApi {
  getDashboardStats(): Promise<AdminDashboardStats>;
  getUsers(): Promise<AdminUserItem[]>;
  toggleUserStatus(publicId: string): Promise<AdminUserItem>;
  getProperties(): Promise<AdminPropertyItem[]>;
  togglePropertyVisibility(publicId: string): Promise<AdminPropertyItem>;
  getAuditLogs(): Promise<AdminAuditLogItem[]>;
}

export const httpAdminApi: AdminApi = {
  async getDashboardStats() {
    const res = await apiClient.get<AdminDashboardStats>('/api/Admin/dashboard');
    return res.data;
  },
  async getUsers() {
    const res = await apiClient.get<AdminUserItem[]>('/api/Admin/users');
    return res.data;
  },
  async toggleUserStatus(publicId: string) {
    const res = await apiClient.put<AdminUserItem>(`/api/Admin/users/${publicId}/toggle-status`);
    return res.data;
  },
  async getProperties() {
    const res = await apiClient.get<AdminPropertyItem[]>('/api/Admin/properties');
    return res.data;
  },
  async togglePropertyVisibility(publicId: string) {
    const res = await apiClient.put<AdminPropertyItem>(`/api/Admin/properties/${publicId}/toggle-visibility`);
    return res.data;
  },
  async getAuditLogs() {
    const res = await apiClient.get<AdminAuditLogItem[]>('/api/Admin/offers');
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
  async getUsers() {
    return [...usersStore];
  },
  async toggleUserStatus(publicId: string) {
    usersStore = usersStore.map((u) => (u.publicId === publicId ? { ...u, isActive: !u.isActive } : u));
    const updated = usersStore.find((u) => u.publicId === publicId);
    if (!updated) throw new Error('User not found');
    return updated;
  },
  async getProperties() {
    return [...propertiesStore];
  },
  async togglePropertyVisibility(publicId: string) {
    propertiesStore = propertiesStore.map((p) => (p.publicId === publicId ? { ...p, isHidden: !p.isHidden } : p));
    const updated = propertiesStore.find((p) => p.publicId === publicId);
    if (!updated) throw new Error('Property not found');
    return updated;
  },
  async getAuditLogs() {
    return [...MOCK_LOGS];
  },
};

export const adminApi: AdminApi = {
  getDashboardStats: () => (apiFlags.useMockAdmin ? mockAdminApi.getDashboardStats() : httpAdminApi.getDashboardStats()),
  getUsers: () => (apiFlags.useMockAdmin ? mockAdminApi.getUsers() : httpAdminApi.getUsers()),
  toggleUserStatus: (id) => (apiFlags.useMockAdmin ? mockAdminApi.toggleUserStatus(id) : httpAdminApi.toggleUserStatus(id)),
  getProperties: () => (apiFlags.useMockAdmin ? mockAdminApi.getProperties() : httpAdminApi.getProperties()),
  togglePropertyVisibility: (id) => (apiFlags.useMockAdmin ? mockAdminApi.togglePropertyVisibility(id) : httpAdminApi.togglePropertyVisibility(id)),
  getAuditLogs: () => (apiFlags.useMockAdmin ? mockAdminApi.getAuditLogs() : httpAdminApi.getAuditLogs()),
};
