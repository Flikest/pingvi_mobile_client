

export function gettingYCoordinates(price: number, topPadding: number, availableHeight: number, fullPriceRange: number, paddedMin: number): number {
    const normalizedPrice = (price - paddedMin) / fullPriceRange;
    return topPadding + (1 - normalizedPrice) * availableHeight;
}
