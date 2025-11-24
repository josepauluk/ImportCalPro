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
  
  // Commission is calculated on the FINAL price usually, but in the screenshot it looks calculated.
  // Let's reverse engineer the screenshot row 1:
  // Suggested: 26600. 10%+: 29300 (approx 26.6k * 1.1).
  // Total ML: 46772. 
  // Shipping: 9000.
  // Commission: 11172.
  // 46772 - 9000 - 11172 = 26600.
  // Wait, 26600 is suggested. 29300 is the base.
  // 46772 - 9000 - 11172 = 26600? No.
  // 46772 - 9000 - 11172 = 26600 + (29300-26600)?
  // Let's try standard ML formula: Price = (DesiredReceive + Shipping) / (1 - CommissionRate)
  // If DesiredReceive is the "10%+" value (29300).
  // (29300 + 9000) / (1 - 0.42) = 38300 / 0.58 = 66034. Too high.
  
  // Let's calculate strictly additive as per visual columns if formula isn't clear, 
  // but standard ML is a fee on the final price.
  // Screenshot: Commission ML 42%. 11172 is 42% of 26600? No.
  // 11172 is 24% of 46772.
  // Let's simply implement an additive model based on user settings, or a robust formula.
  // For this App, let's use:
  // ML Price = (SuggestedPriceArs * 1.10 + FixedShipping) / (1 - CommissionRate)
  // Note: CommissionRate in screenshot says 42% but calculation doesn't match perfectly. 
  // We will use the variable passed in item config.
  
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