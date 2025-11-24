import { InventoryItem, AppSettings } from './types';

/**
 * Calculates the sales price details for a single inventory item
 * based on the current dollar rate and its historical/last cost.
 */
export const calculateItemPricing = (item: InventoryItem, settings: AppSettings) => {
  // 1. Base Cost: The prompt says "if it exists, take the highest historical sales price".
  // We interpret this as using the highest historical COST to ensure we don't underprice.
  // If we used last cost, we might lose money on old stock if prices went up, or lose money if prices went down but we bought high.
  // Safest import logic: Use Max Historical Cost or Replacement Cost. 
  // Let's use Max Historical Cost USD as the basis.
  const baseCostUsd = item.maxHistoricalCostUsd || item.lastCostUsd || 0;
  
  const marginDec = item.lastMarginConfig.desiredMargin / 100;
  const vatDec = settings.defaultVatRate;
  
  // Logic Flow from Screenshot:
  // Costo U -> Ganancia Deseada -> Precio + Ganancia -> IVA -> Precio Venta Sugerido
  
  // Step 1: Price with Profit (Net)
  const priceWithProfitUsd = baseCostUsd * (1 + marginDec);
  
  // Step 2: Add VAT
  const priceWithVatUsd = priceWithProfitUsd * (1 + vatDec);
  
  // Step 3: Suggested Price ARS
  const suggestedPriceArs = priceWithVatUsd * settings.currentDollarRate;

  // Mercado Libre Logic
  // The prompt screenshot shows: 10% + Commission ML + Envío ML
  // Usually this is additive on top of a base price or a reverse calculation.
  // Looking at the columns: "Precio de Venta Sugerido" -> "10%+" -> "Comision ML" -> "Envio ML" -> "Total P. Venta ML"
  // Let's assume the user wants to earn the Suggested Price (Net of ML costs) OR the calculation adds top.
  // Screenshot: Suggested $26.600 -> 10% ($29.300) -> Commission ($11.172) -> Shipping ($9.000) -> Total ($46.772)
  
  // Interpreting the screenshot flow:
  // Base for ML = Suggested Price ARS * 1.10 (The 10% buffer)
  const baseMlArs = suggestedPriceArs * 1.10;
  
  const mlCommissionRate = item.lastMarginConfig.mlCommission / 100; // e.g., 0.42
  // We interpret the user's requirement as: "Calculate ML price automatically".
  // Robust Formula: FinalPrice = (DesiredNet + ShippingCost) / (1 - Tax/CommissionFactor)
  // Let's use: DesiredNet = SuggestedPriceArs * 1.10 (The buffer).
  const mlBufferMultiplier = 1.10;
  const desiredNetForMl = suggestedPriceArs * mlBufferMultiplier;
  
  // Avoid division by zero
  const divisor = 1 - mlCommissionRate;
  const calculatedMlPriceArs = divisor > 0 
    ? (desiredNetForMl + item.lastMarginConfig.mlShipping) / divisor
    : 0;

  return {
    baseCostUsd,
    priceWithProfitUsd,
    suggestedPriceArs: Math.ceil(suggestedPriceArs / 10) * 10, // Round to nearest 10
    calculatedMlPriceArs: Math.ceil(calculatedMlPriceArs / 100) * 100, // Round to nearest 100
    manualPriceArs: item.manualPriceArs
  };
};

export const formatCurrency = (amount: number, currency: 'USD' | 'ARS') => {
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(amount);
};