import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { PropertyDetailsDto, PropertyListItemDto } from '@/shared/api/types';
import { PropertyCard } from '../components/PropertyCard';
import { PropertySpecs } from '../components/PropertySpecs';

const baseProperty: PropertyListItemDto = {
  publicId: 'prop-1',
  title: 'Luxury Apartment in Zamalek',
  city: 'Cairo',
  price: 9200000,
  areaSqm: 210,
  bedrooms: 3,
  bathrooms: 2,
  listingType: 'Sale',
  propertyType: 'Apartment',
  status: 'Available',
};

describe('Property Display (PropertyCard & PropertySpecs)', () => {
  it('displays area in m² and price formatted in EGP on PropertyCard', () => {
    render(
      <MemoryRouter>
        <PropertyCard property={baseProperty} />
      </MemoryRouter>
    );

    expect(screen.getByText(/210 m²/i)).toBeInTheDocument();
    expect(screen.getByText(/9,200,000/)).toBeInTheDocument();
    expect(screen.getByText(/EGP/i)).toBeInTheDocument();
  });

  it('shows "Rented" label ONLY when listingType === "Rent" && status === "Sold"', () => {
    const rentedProperty: PropertyListItemDto = {
      ...baseProperty,
      publicId: 'prop-rented',
      listingType: 'Rent',
      status: 'Sold',
      price: 42000,
    };

    const { rerender } = render(
      <MemoryRouter>
        <PropertyCard property={rentedProperty} />
      </MemoryRouter>
    );

    expect(screen.getByText('Rented')).toBeInTheDocument();

    const soldSaleProperty: PropertyListItemDto = {
      ...baseProperty,
      publicId: 'prop-sold',
      listingType: 'Sale',
      status: 'Sold',
    };

    rerender(
      <MemoryRouter>
        <PropertyCard property={soldSaleProperty} />
      </MemoryRouter>
    );

    expect(screen.getByText('Sold')).toBeInTheDocument();
    expect(screen.queryByText('Rented')).not.toBeInTheDocument();
  });

  it('displays area in m² on PropertySpecs', () => {
    const details: PropertyDetailsDto = {
      ...baseProperty,
      areaSqm: 345,
      createdAt: '2026-11-20T10:00:00Z',
    };

    render(<PropertySpecs property={details} />);
    expect(screen.getByText('345 m²')).toBeInTheDocument();
  });
});
