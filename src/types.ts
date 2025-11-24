export interface Product {
  id: string;
  code: string;
  name: string;
  imageUrl?: string;
  category?: string;
}

export interface PurchaseItem {
  productId: string;
  quantity: number;
  unitPriceUsd: number; // The FOB price
  colors?: string;
  // Calculated snapshot at time of purchase
  unitShippingCostUsd: number;
  unitTaxCostUsd: number;
  unitTotalCostUsd: number;
  unitTotalCostArs: number;
  
  // Pricing config specific to this batch (snapshot)
  desiredMarginPercentage: number;
  mlCommissionPercentage: number;
  mlFixedShippingCostArs: number;
}

export interface Purchase {
  id: string;
  date: string;
  receptionDate: string;
  purchaseDollarRate: number; // The rate on the day of purchase/payment
  
  // Global costs for the shipment
  totalGoodsCostUsd: number;
  totalShippingCostUsd: number;
  totalTaxCostArs: number; // Usually taxes are paid in ARS, but we convert to USD for the sheet logic often. We will track in USD equivalent for uniformity or ask user.
  // Based on screenshot, taxes seem to be entered in USD or converted. We will assume inputs are USD for simplicity or converted at that day's rate.
  totalTaxCostUsd: number; 

  items: PurchaseItem[];
  notes?: string;
}

export interface InventoryItem extends Product {
  totalStock: number;
  // The highest historical cost found
  maxHistoricalCostUsd: number;
  // The most recent cost
  lastCostUsd: number;
  
  // Sales overrides
  manualPriceArs: number | null;
  
  // Cached calculation parameters from latest purchase
  lastMarginConfig: {
    desiredMargin: number;
    mlCommission: number;
    mlShipping: number;
  };
}

export interface AppSettings {
  currentDollarRate: number; // The "Blue" or "MEP" rate for today for sales calculations
  defaultVatRate: number; // IVA usually 21%
}

export enum CostDistributionMethod {
  VALUE = 'VALUE', // Distribute by % of total value (Standard)
  VOLUME = 'VOLUME' // Distribute by quantity (less common for diverse items)
}