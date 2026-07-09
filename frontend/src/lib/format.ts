export function formatPrice(amount: number, currency: string): string {
  return new Intl.NumberFormat('en-EG', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatArea(areaSqm: number): string {
  return `${areaSqm} m²`;
}

export function bedroomsLabel(bedrooms: number): string {
  return bedrooms === 0 ? 'Studio' : `${bedrooms} bed${bedrooms > 1 ? 's' : ''}`;
}

export function bathroomsLabel(bathrooms: number): string {
  return `${bathrooms} bath${bathrooms > 1 ? 's' : ''}`;
}

export function formatListingDate(isoDate: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(isoDate));
}
