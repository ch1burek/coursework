export function calcPrice(
  basePrice: number,
  pricePerKm: number,
  distanceKm: number
): number {
  return Math.round(basePrice + distanceKm * pricePerKm);
}

export function formatPrice(value: number): string {
  return `${new Intl.NumberFormat("uk-UA").format(value)} ₴`;
}
