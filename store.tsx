import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Product, Purchase, InventoryItem, AppSettings } from './types';
import { DEFAULT_SETTINGS } from './constants';

interface StoreContextType {
  products: Product[];
  purchases: Purchase[];
  inventory: InventoryItem[];
  settings: AppSettings;
  addProduct: (product: Product) => void;
  addPurchase: (purchase: Purchase) => void;
  updatePurchase: (purchase: Purchase) => void;
  updateSettings: (settings: AppSettings) => void;
  updateProductPrice: (productId: string, manualPrice: number) => void;
  updateProductImage: (productId: string, imageUrl: string) => void;
  updateStock: (productId: string, newTotalStock: number) => void;
  getProduct: (id: string) => Product | undefined;
}

const StoreContext = createContext<StoreContextType | undefined>(undefined);

export const StoreProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  // Load from localStorage or use defaults
  const [products, setProducts] = useState<Product[]>(() => {
    const saved = localStorage.getItem('products');
    return saved ? JSON.parse(saved) : [];
  });

  const [purchases, setPurchases] = useState<Purchase[]>(() => {
    const saved = localStorage.getItem('purchases');
    return saved ? JSON.parse(saved) : [];
  });

  const [settings, setSettings] = useState<AppSettings>(() => {
    const saved = localStorage.getItem('settings');
    return saved ? JSON.parse(saved) : DEFAULT_SETTINGS;
  });

  // Track manual stock adjustments (difference between calculated purchase history and actual physical count)
  const [stockAdjustments, setStockAdjustments] = useState<Record<string, number>>(() => {
    const saved = localStorage.getItem('stock_adjustments');
    return saved ? JSON.parse(saved) : {};
  });

  const [inventory, setInventory] = useState<InventoryItem[]>([]);

  // Persist changes
  useEffect(() => {
    localStorage.setItem('products', JSON.stringify(products));
  }, [products]);

  useEffect(() => {
    localStorage.setItem('purchases', JSON.stringify(purchases));
  }, [purchases]);

  useEffect(() => {
    localStorage.setItem('settings', JSON.stringify(settings));
  }, [settings]);

  useEffect(() => {
    localStorage.setItem('stock_adjustments', JSON.stringify(stockAdjustments));
  }, [stockAdjustments]);

  // Rebuild Inventory Logic whenever purchases/products/adjustments change
  useEffect(() => {
    const invMap = new Map<string, InventoryItem>();

    // Initialize from products
    products.forEach(p => {
      invMap.set(p.id, {
        ...p,
        totalStock: 0,
        maxHistoricalCostUsd: 0,
        lastCostUsd: 0,
        manualPriceArs: null,
        lastMarginConfig: { desiredMargin: 60, mlCommission: 42, mlShipping: 0 }
      });
    });

    // Restore manual prices
    const savedInv = localStorage.getItem('inventory_meta');
    const savedInvMap = savedInv ? new Map(JSON.parse(savedInv)) : new Map();

    // Process purchases
    const sortedPurchases = [...purchases].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    sortedPurchases.forEach(purchase => {
      purchase.items.forEach(item => {
        const existing = invMap.get(item.productId);
        if (existing) {
          existing.totalStock += item.quantity;
          existing.lastCostUsd = item.unitTotalCostUsd;
          existing.maxHistoricalCostUsd = Math.max(existing.maxHistoricalCostUsd, item.unitTotalCostUsd);
          existing.lastMarginConfig = {
            desiredMargin: item.desiredMarginPercentage,
            mlCommission: item.mlCommissionPercentage,
            mlShipping: item.mlFixedShippingCostArs
          };
          
          if (savedInvMap.has(item.productId)) {
             existing.manualPriceArs = savedInvMap.get(item.productId).manualPriceArs;
          }
        }
      });
    });

    // Apply Stock Adjustments
    invMap.forEach((item, id) => {
      const adjustment = stockAdjustments[id] || 0;
      item.totalStock += adjustment;
      // Prevent negative stock visually if desired, though mathematically possible
      // item.totalStock = Math.max(0, item.totalStock); 
    });

    setInventory(Array.from(invMap.values()));
  }, [products, purchases, stockAdjustments]); 

  // Persist inventory meta (manual prices) separately
  useEffect(() => {
    const meta = inventory.map(i => [i.id, { manualPriceArs: i.manualPriceArs }]);
    localStorage.setItem('inventory_meta', JSON.stringify(meta));
  }, [inventory]);


  const addProduct = (product: Product) => {
    setProducts(prev => [...prev, product]);
  };

  const addPurchase = (purchase: Purchase) => {
    setPurchases(prev => [...prev, purchase]);
  };

  const updatePurchase = (updatedPurchase: Purchase) => {
    setPurchases(prev => prev.map(p => p.id === updatedPurchase.id ? updatedPurchase : p));
  };

  const updateSettings = (newSettings: AppSettings) => {
    setSettings(newSettings);
  };

  const updateProductPrice = (productId: string, manualPrice: number) => {
    setInventory(prev => prev.map(item => 
      item.id === productId ? { ...item, manualPriceArs: manualPrice } : item
    ));
  };

  const updateProductImage = (productId: string, imageUrl: string) => {
    setProducts(prev => prev.map(p => p.id === productId ? { ...p, imageUrl } : p));
  };

  const updateStock = (productId: string, newTotalStock: number) => {
    // Calculate what the stock SHOULD be based purely on purchases
    const calculatedStock = purchases.reduce((acc, purchase) => {
      const item = purchase.items.find(i => i.productId === productId);
      return acc + (item ? item.quantity : 0);
    }, 0);

    // The adjustment is the difference
    const adjustment = newTotalStock - calculatedStock;
    
    setStockAdjustments(prev => ({
      ...prev,
      [productId]: adjustment
    }));
  };

  const getProduct = (id: string) => products.find(p => p.id === id);

  return (
    <StoreContext.Provider value={{
      products,
      purchases,
      inventory,
      settings,
      addProduct,
      addPurchase,
      updatePurchase,
      updateSettings,
      updateProductPrice,
      updateProductImage,
      updateStock,
      getProduct
    }}>
      {children}
    </StoreContext.Provider>
  );
};

export const useStore = () => {
  const context = useContext(StoreContext);
  if (!context) {
    throw new Error('useStore must be used within a StoreProvider');
  }
  return context;
};