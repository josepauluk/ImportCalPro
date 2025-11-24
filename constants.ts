import { AppSettings } from "./types";

export const DEFAULT_SETTINGS: AppSettings = {
  currentDollarRate: 1200, // Default placeholder
  defaultVatRate: 0.21, // 21%
};

export const DEFAULT_MARGIN = 60; // 60%
export const DEFAULT_ML_COMMISSION = 42; // 42% based on screenshot (high due to taxes/platform fees)
export const DEFAULT_ML_SHIPPING = 9000; // ARS

export const NAV_LINKS = [
  { name: 'Dashboard', path: '/', icon: 'LayoutDashboard' },
  { name: 'Nueva Compra', path: '/purchase/new', icon: 'ShoppingCart' },
  { name: 'Historial Compras', path: '/purchases', icon: 'History' },
  { name: 'Stock y Precios', path: '/inventory', icon: 'Package' },
  { name: 'Configuración', path: '/settings', icon: 'Settings' },
];