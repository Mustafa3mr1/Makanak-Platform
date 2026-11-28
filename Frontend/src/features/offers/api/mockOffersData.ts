import type { OfferDetailsDto, OfferListItemDto } from '@/shared/api/types';

export const MOCK_OFFERS: OfferDetailsDto[] = [
  {
    publicId: 'off-a1b2c3d4-e5f6-7890-1111-aaaaaaaaaaaa',
    property: {
      publicId: '8a1d3e2c-4b5f-5092-ac23-69f2d7b34502',
      title: 'Spacious Nile View Apartment in Zamalek',
      city: 'Cairo',
      listingType: 'Sale',
      status: 'Available',
      primaryImageUrl: 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=80',
    },
    counterparty: {
      publicId: 'c1a4e219-90b5-4e78-98f2-bb4433aa1102',
      fullName: 'Layla Mansour (Owner)',
    },
    myOfferPrice: 8800000,
    latestPrice: 9000000,
    roundNumber: 2,
    status: 'Countered',
    createdAt: '2026-11-25T12:00:00Z',
    updatedAt: '2026-11-26T09:30:00Z',
    allowedActions: ['accept', 'reject'],
    rowVersion: 'AAAAAAAAC0A=',
    history: [
      {
        actorFullName: 'Ahmed Hassan',
        actorRole: 'Seeker',
        actionType: 'Submitted',
        price: 8800000,
        roundNumber: 1,
        createdAt: '2026-11-25T12:00:00Z',
      },
      {
        actorFullName: 'Layla Mansour',
        actorRole: 'Owner',
        actionType: 'Countered',
        price: 9000000,
        roundNumber: 2,
        createdAt: '2026-11-26T09:30:00Z',
      },
    ],
  },
  {
    publicId: 'off-b2c3d4e5-f6a7-8901-2222-bbbbbbbbbbbb',
    property: {
      publicId: '7f9c2d1b-3a4e-4f81-9b12-58e1c6a23401',
      title: 'Modern Luxury Villa in New Cairo Palm Hills',
      city: 'New Cairo',
      listingType: 'Sale',
      status: 'Available',
      primaryImageUrl: 'https://images.unsplash.com/photo-1613977257363-707ba9348227?auto=format&fit=crop&w=1200&q=80',
    },
    counterparty: {
      publicId: 'c1a4e219-90b5-4e78-98f2-bb4433aa1101',
      fullName: 'Dr. Tariq El-Masry (Owner)',
    },
    myOfferPrice: 17500000,
    latestPrice: 17500000,
    roundNumber: 1,
    status: 'Pending',
    createdAt: '2026-11-27T15:45:00Z',
    updatedAt: null,
    allowedActions: ['accept', 'reject'],
    rowVersion: 'AAAAAAAAC0B=',
    history: [
      {
        actorFullName: 'Ahmed Hassan',
        actorRole: 'Seeker',
        actionType: 'Submitted',
        price: 17500000,
        roundNumber: 1,
        createdAt: '2026-11-27T15:45:00Z',
      },
    ],
  },
  {
    publicId: 'off-c3d4e5f6-a7b8-9012-3333-cccccccccccc',
    property: {
      publicId: '9b2e4f3d-5c6a-6103-bd34-70a3e8c45603',
      title: 'Elegant Duplex Penthouse in Sheikh Zayed Beverly Hills',
      city: 'Sheikh Zayed',
      listingType: 'Rent',
      status: 'Available',
      primaryImageUrl: 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=80',
    },
    counterparty: {
      publicId: 'c1a4e219-90b5-4e78-98f2-bb4433aa1103',
      fullName: 'Eng. Karim Fouad (Owner)',
    },
    myOfferPrice: 42000,
    latestPrice: 42000,
    roundNumber: 1,
    status: 'Accepted',
    createdAt: '2026-11-22T10:00:00Z',
    updatedAt: '2026-11-23T11:00:00Z',
    allowedActions: [],
    rowVersion: 'AAAAAAAAC0C=',
    history: [
      {
        actorFullName: 'Ahmed Hassan',
        actorRole: 'Seeker',
        actionType: 'Submitted',
        price: 42000,
        roundNumber: 1,
        createdAt: '2026-11-22T10:00:00Z',
      },
      {
        actorFullName: 'Eng. Karim Fouad',
        actorRole: 'Owner',
        actionType: 'Accepted',
        price: 42000,
        roundNumber: 1,
        createdAt: '2026-11-23T11:00:00Z',
      },
    ],
  },
  {
    publicId: 'off-d4e5f6a7-b8c9-0123-4444-dddddddddddd',
    property: {
      publicId: '2e5b7c6a-8f9d-9436-e067-03d6b1f78906',
      title: 'Sunny Garden Apartment in Degla Maadi',
      city: 'Cairo',
      listingType: 'Sale',
      status: 'Available',
      primaryImageUrl: 'https://images.unsplash.com/photo-1560185127-6ed189bf02f4?auto=format&fit=crop&w=1200&q=80',
    },
    counterparty: {
      publicId: 'c1a4e219-90b5-4e78-98f2-bb4433aa1106',
      fullName: 'Mona Soliman (Owner)',
    },
    myOfferPrice: 5100000,
    latestPrice: 5100000,
    roundNumber: 1,
    status: 'Rejected',
    createdAt: '2026-11-20T14:00:00Z',
    updatedAt: '2026-11-21T16:00:00Z',
    allowedActions: [],
    rowVersion: 'AAAAAAAAC0D=',
    history: [
      {
        actorFullName: 'Ahmed Hassan',
        actorRole: 'Seeker',
        actionType: 'Submitted',
        price: 5100000,
        roundNumber: 1,
        createdAt: '2026-11-20T14:00:00Z',
      },
      {
        actorFullName: 'Mona Soliman',
        actorRole: 'Owner',
        actionType: 'Rejected',
        price: 5100000,
        roundNumber: 1,
        createdAt: '2026-11-21T16:00:00Z',
      },
    ],
  },
];

export const MOCK_OFFER_LIST_ITEMS: OfferListItemDto[] = MOCK_OFFERS.map((o) => ({
  publicId: o.publicId,
  property: o.property,
  counterparty: o.counterparty,
  myOfferPrice: o.myOfferPrice,
  latestPrice: o.latestPrice,
  roundNumber: o.roundNumber,
  status: o.status,
  createdAt: o.createdAt,
  updatedAt: o.updatedAt,
}));

export const MOCK_INCOMING_OFFERS: OfferDetailsDto[] = [
  MOCK_OFFERS[1], // Pending Round 1 on New Cairo Villa - Owner can counter, accept, reject!
  MOCK_OFFERS[0], // Countered Round 2 on Zamalek Apartment
  MOCK_OFFERS[2], // Accepted deal on Sheikh Zayed Duplex
];

export const MOCK_INCOMING_OFFER_LIST_ITEMS: OfferListItemDto[] = MOCK_INCOMING_OFFERS.map((o) => ({
  publicId: o.publicId,
  property: o.property,
  counterparty: {
    publicId: 'user-seeker-1111-2222-333333333333',
    fullName: 'Ahmed Hassan (Seeker)',
  },
  myOfferPrice: o.myOfferPrice,
  latestPrice: o.latestPrice,
  roundNumber: o.roundNumber,
  status: o.status,
  createdAt: o.createdAt,
  updatedAt: o.updatedAt,
}));
