// Утилиты для преобразования цен в Y-координаты
// ЕДИНАЯ формула для всех компонентов графика

export class PriceCoordinateTransform {
    private minPrice: number;
    private maxPrice: number;
    private canvasHeight: number;
    private priceRange: number;

    constructor(minPrice: number, maxPrice: number, canvasHeight: number) {
        // Добавляем padding к диапазону цен для лучшей видимости
        const priceRange = maxPrice - minPrice;
        const padding = priceRange * 0.1;
        
        this.minPrice = minPrice - padding;
        this.maxPrice = maxPrice + padding;
        this.priceRange = this.maxPrice - this.minPrice;
        this.canvasHeight = canvasHeight;
    }

    /**
     * Преобразует цену в Y-координату
     * ВАЖНО: использует отрицательное значение для Skia (Y растёт вниз)
     */
    public priceToY(price: number): number {
        const relativePrice = (price - this.minPrice) / this.priceRange;
        return this.canvasHeight * -relativePrice;
    }

    /**
     * Обратное преобразование: Y-координата в цену
     */
    public yToPrice(y: number): number {
        const relativeY = y / this.canvasHeight;
        return this.minPrice - (relativeY * this.priceRange);
    }

    public getMinPrice(): number {
        return this.minPrice;
    }

    public getMaxPrice(): number {
        return this.maxPrice;
    }

    public getPriceRange(): number {
        return this.priceRange;
    }
}
