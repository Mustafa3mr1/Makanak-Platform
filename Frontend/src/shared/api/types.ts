import type { components, paths } from './generated-types';

export type Schemas = components['schemas'];

// Domain Enums
export type PropertyStatus = Schemas['PropertyStatus'];
export type PropertyType = Schemas['PropertyType'];
export type ListingType = Schemas['ListingType'];
export type OfferStatus = Schemas['OfferStatus'];
export type UserType = Schemas['UserType'];
export type NegotiationActionType = Schemas['NegotiationActionType'];

// Property Query Params
export type PropertySearchParams = NonNullable<paths['/api/Properties']['get']['parameters']['query']>;

// Auth DTOs
export type RegisterRequestDto = Schemas['RegisterRequestDto'];
export type LoginRequestDto = Schemas['LoginRequestDto'];
export type AuthResponseDto = Schemas['AuthResponseDto'];
export type UserProfileDto = Schemas['UserProfileDto'];
export type UpdateUserProfileRequestDto = Schemas['UpdateUserProfileRequestDto'];

// Property DTOs
export type PropertyDetailsDto = Schemas['PropertyDetailsDto'];
export type PropertyListItemDto = Schemas['PropertyListItemDto'];
export type PropertyListItemDtoPagedResult = Schemas['PropertyListItemDtoPagedResult'];
export type PropertyImageItemDto = Schemas['PropertyImageItemDto'];
export interface CityOptionDto {
  value: string;
  canonicalKey: string;
  englishName: string;
  arabicName: string;
  aliases: string[];
  isKnown: boolean;
}
export type CreatePropertyRequestDto = Schemas['CreatePropertyRequestDto'];
export type UpdatePropertyRequestDto = Schemas['UpdatePropertyRequestDto'];

// Offer & Negotiation DTOs
export interface OfferHandoffRequestDto {
  viewingSchedule?: string | null;
  hasFlexibleSchedule: boolean;
  contactInfo?: string | null;
  handoffNote?: string | null;
}

export type OfferDetailsDto = Schemas['OfferDetailsDto'] & {
  ownerViewingSchedule?: string | null;
  hasFlexibleSchedule?: boolean | null;
  ownerContactInfo?: string | null;
  ownerHandoffNote?: string | null;
};
export type OfferListItemDto = Schemas['OfferListItemDto'];
export type OfferListItemDtoPagedResult = Schemas['OfferListItemDtoPagedResult'];
export type NegotiationHistoryItemDto = Schemas['NegotiationHistoryItemDto'];
export type CreateOfferRequestDto = Schemas['CreateOfferRequestDto'];
export type CounterOfferRequestDto = Schemas['CounterOfferRequestDto'];
export type WithdrawOfferRequestDto = Schemas['WithdrawOfferRequestDto'];

// Dashboard DTOs
export type OwnerDashboardDto = Schemas['OwnerDashboardDto'];
export type SeekerDashboardDto = Schemas['SeekerDashboardDto'];

// Admin DTOs (aligned with the regenerated OpenAPI schemas)
// The generated schemas mark every member optional because the C# records do not
// emit a `required` array. The Admin API always returns complete rows, so these
// aliases restore the non-null contract the Admin screens rely on.
type NonNullSchema<T> = { [K in keyof T]-?: NonNullable<T[K]> };

export type AdminDashboardStatsDto = NonNullSchema<Schemas['AdminDashboardStatsDto']>;
export type AdminUserItemDto = NonNullSchema<Schemas['AdminUserItemDto']>;
export type AdminPropertyItemDto = NonNullSchema<Schemas['AdminPropertyItemDto']>;
export type AdminOfferAuditItemDto = NonNullSchema<Schemas['AdminOfferAuditItemDto']>;

export interface PagedResult<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

export type AdminUserItemDtoPagedResult = PagedResult<AdminUserItemDto>;
export type AdminPropertyItemDtoPagedResult = PagedResult<AdminPropertyItemDto>;
export type AdminOfferAuditItemDtoPagedResult = PagedResult<AdminOfferAuditItemDto>;

// RFC 7807 ProblemDetails
export interface ProblemDetails {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  instance?: string;
  code?: string;
  errors?: Record<string, string[]>;
}

export { paths };
