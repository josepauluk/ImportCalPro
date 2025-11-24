import React, { useState, useMemo } from 'react';
import { useStore } from '../store';
import { Product, Purchase, PurchaseItem } from '../types';
import { DEFAULT_MARGIN, DEFAULT_ML_COMMISSION, DEFAULT_ML_SHIPPING } from '../constants';
import { Plus, Trash2, Search, Calculator, Save, X, RefreshCw, Image as ImageIcon, Wand2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

// Helper interface for the form state where inputs are strings to allow easy editing
interface PurchaseItemForm {
  tempId: string;
  productId: string;
  productCode?: string;
  productName?: string;
  productImageUrl?: string;
  quantity: string;
  unitPriceUsd: string;
  desiredMarginPercentage: string;
  mlCommissionPercentage: string;
  mlFixedShippingCostArs: string;
  
  // Calculated fields for display (optional in form state)
  unitShippingCostUsd?: number;
  unitTaxCostUsd?: number;
  unitTotalCostUsd?: number;
  unitTotalCostArs?: number;
}

export const NewPurchase: React.FC = () => {
  const { products, addProduct, addPurchase, updateSettings, settings } = useStore();
  const navigate = useNavigate();

  // Header Data - Using strings for numeric inputs to allow decimal typing
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [receptionDate, setReceptionDate] = useState('');
  const [purchaseDollarRate, setPurchaseDollarRate] = useState<string>(settings.currentDollarRate.toString());
  const [totalShippingUsd, setTotalShippingUsd] = useState<string>('');
  const [totalTaxUsd, setTotalTaxUsd] = useState<string>('');
  const [shouldUpdateGlobalDollar, setShouldUpdateGlobalDollar] = useState(true);
  
  // Items
  const [items, setItems] = useState<PurchaseItemForm[]>([]);
  
  // Product Selection Modal/State
  const [showProductSearch, setShowProductSearch] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [isCreatingProduct, setIsCreatingProduct] = useState(false);
  const [newProductData, setNewProductData] = useState({ code: '', name: '' });

  // Helper to parse localized input (comma or dot)
  const parseInput = (val: string) => parseFloat(val.replace(',', '.')) || 0;

  // Derived Totals
  const totalGoodsUsd = useMemo(() => {
    return items.reduce((sum, item) => {
      const price = parseInput(item.unitPriceUsd);
      const qty = parseInput(item.quantity);
      return sum + (price * qty);
    }, 0);
  }, [items]);

  const handleAddItem = () => {
    setShowProductSearch(true);
  };

  const selectProduct = (product: Product) => {
    setItems(prev => [...prev, {
      tempId: Math.random().toString(36),
      productId: product.id,
      productCode: product.code,
      productName: product.name,
      productImageUrl: product.imageUrl,
      quantity: '1',
      unitPriceUsd: '',
      desiredMarginPercentage: DEFAULT_MARGIN.toString(),
      mlCommissionPercentage: DEFAULT_ML_COMMISSION.toString(),
      mlFixedShippingCostArs: DEFAULT_ML_SHIPPING.toString()
    }]);
    setShowProductSearch(false);
  };

  const createAndSelectProduct = () => {
    if(!newProductData.code || !newProductData.name) return;
    const newProd: Product = {
      id: Math.random().toString(36).substr(2, 9),
      code: newProductData.code,
      name: newProductData.name
    };
    addProduct(newProd);
    selectProduct(newProd);
    setIsCreatingProduct(false);
    setNewProductData({ code: '', name: '' });
  };

  const updateItem = (tempId: string, field: keyof PurchaseItemForm, value: string) => {
    // Allow valid decimal characters only (digits, dot, comma)
    if (field !== 'productCode' && field !== 'productName' && !/^[\d.,]*$/.test(value)) {
      return;
    }
    setItems(prev => prev.map(item => item.tempId === tempId ? { ...item, [field]: value } : item));
  };

  const removeItem = (tempId: string) => {
    setItems(prev => prev.filter(item => item.tempId !== tempId));
  };

  // Estimate Taxes
  const estimateTaxes = () => {
    // Simplified estimation: 75% of (Goods + Shipping)
    // This is a common heuristic, though real taxes vary by HS code
    const shipping = parseInput(totalShippingUsd);
    if (totalGoodsUsd > 0) {
      const estimatedBase = totalGoodsUsd + shipping;
      const estimatedTax = estimatedBase * 0.75; // 75%
      setTotalTaxUsd(estimatedTax.toFixed(2));
    }
  };

  // PRORATEO CALCULATION
  const calculateProration = (): PurchaseItem[] => {
    if (totalGoodsUsd === 0) return [];
    
    const shippingTotal = parseInput(totalShippingUsd);
    const taxTotal = parseInput(totalTaxUsd);
    const dollarRate = parseInput(purchaseDollarRate);

    return items.map(item => {
      const unitPrice = parseInput(item.unitPriceUsd);
      const qty = parseInput(item.quantity) || 1;
      const itemTotalUsd = unitPrice * qty;
      
      const percentageOfTotal = totalGoodsUsd > 0 ? itemTotalUsd / totalGoodsUsd : 0;
      
      // Prorated totals for this line item
      const lineShipping = shippingTotal * percentageOfTotal;
      const lineTax = taxTotal * percentageOfTotal;
      
      // Unit costs
      const unitShipping = lineShipping / qty;
      const unitTax = lineTax / qty;
      const unitTotal = unitPrice + unitShipping + unitTax;

      return {
        productId: item.productId,
        quantity: qty,
        unitPriceUsd: unitPrice,
        colors: '', // Default or add field if needed
        unitShippingCostUsd: unitShipping,
        unitTaxCostUsd: unitTax,
        unitTotalCostUsd: unitTotal,
        unitTotalCostArs: unitTotal * dollarRate,
        desiredMarginPercentage: parseInput(item.desiredMarginPercentage),
        mlCommissionPercentage: parseInput(item.mlCommissionPercentage),
        mlFixedShippingCostArs: parseInput(item.mlFixedShippingCostArs)
      } as PurchaseItem;
    });
  };

  const handleSave = () => {
    const dollarRate = parseInput(purchaseDollarRate);
    if (!dollarRate || items.length === 0) {
      alert("Por favor ingrese la cotización del dólar y agregue productos.");
      return;
    }

    const finalItems = calculateProration();
    const shippingTotal = parseInput(totalShippingUsd);
    const taxTotal = parseInput(totalTaxUsd);
    
    const newPurchase: Purchase = {
      id: Math.random().toString(36).substr(2, 9),
      date,
      receptionDate,
      purchaseDollarRate: dollarRate,
      totalGoodsCostUsd: totalGoodsUsd,
      totalShippingCostUsd: shippingTotal,
      totalTaxCostUsd: taxTotal,
      totalTaxCostArs: taxTotal * dollarRate, 
      items: finalItems
    };

    addPurchase(newPurchase);

    // Optionally update global settings
    if (shouldUpdateGlobalDollar) {
      updateSettings({
        ...settings,
        currentDollarRate: dollarRate
      });
    }

    navigate('/purchases');
  };

  // Filter products for search
  const filteredProducts = products.filter(p => 
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    p.code.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6 pb-20">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
           <h2 className="text-2xl font-bold text-gray-800">Nueva Compra</h2>
           <p className="text-gray-500 text-sm">Puedes guardar con valores estimados y corregirlos luego.</p>
        </div>
        
        <button 
          onClick={handleSave}
          className="bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-3 rounded-lg font-bold flex items-center gap-2 shadow-md transition-all w-full sm:w-auto justify-center"
        >
          <Save size={20} /> Guardar Compra
        </button>
      </div>

      {/* Master Inputs */}
      <div className="bg-white p-6 rounded-xl shadow-md border border-gray-200 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* Fecha Compra */}
        <div>
          <label className="block text-sm font-bold text-gray-700 mb-2">Fecha Compra</label>
          <input 
            type="date" 
            value={date} 
            onChange={e => setDate(e.target.value)} 
            className="w-full bg-white border border-gray-300 rounded-lg p-3 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none text-gray-900" 
          />
        </div>

        {/* Fecha Recepción */}
        <div>
          <label className="block text-sm font-bold text-gray-700 mb-2">Fecha Recepción (Est.)</label>
          <input 
            type="date" 
            value={receptionDate} 
            onChange={e => setReceptionDate(e.target.value)} 
            className="w-full bg-white border border-gray-300 rounded-lg p-3 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none text-gray-900" 
          />
        </div>

        {/* Precio Dólar */}
        <div>
          <label className="block text-sm font-bold text-gray-700 mb-2">Precio Dólar (Compra)</label>
          <div className="relative">
            <span className="absolute left-3 top-3 text-gray-500 font-bold">$</span>
            <input 
              type="text" 
              inputMode="decimal"
              value={purchaseDollarRate} 
              onChange={e => /^[\d.,]*$/.test(e.target.value) && setPurchaseDollarRate(e.target.value)} 
              className="w-full bg-white border border-gray-300 rounded-lg p-3 pl-8 focus:ring-2 focus:ring-emerald-500 outline-none font-medium text-gray-900" 
              placeholder="0.00" 
            />
          </div>
          <div className="flex items-center mt-2">
            <input 
              type="checkbox" 
              id="updateGlobal" 
              checked={shouldUpdateGlobalDollar} 
              onChange={e => setShouldUpdateGlobalDollar(e.target.checked)}
              className="w-4 h-4 text-emerald-600 border-gray-300 rounded focus:ring-emerald-500"
            />
            <label htmlFor="updateGlobal" className="ml-2 text-xs text-gray-600 cursor-pointer">
              Actualizar cotización global del sistema
            </label>
          </div>
        </div>

        {/* Total Mercadería (Calculated) */}
        <div>
          <label className="block text-sm font-bold text-gray-700 mb-2">Total Mercadería (Calculado)</label>
          <div className="relative">
            <span className="absolute left-3 top-3 text-gray-500 font-bold">$</span>
            <input 
              type="text" 
              disabled
              value={totalGoodsUsd.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} 
              className="w-full bg-slate-50 border border-gray-300 rounded-lg p-3 pl-8 font-bold text-slate-700 cursor-default" 
            />
          </div>
          <p className="text-xs text-gray-400 mt-1">Suma automática de items</p>
        </div>

        {/* Total Flete */}
        <div>
          <label className="block text-sm font-bold text-gray-700 mb-2">Total Flete (USD)</label>
          <div className="relative">
            <span className="absolute left-3 top-3 text-gray-500 font-bold">USD</span>
            <input 
              type="text" 
              inputMode="decimal"
              value={totalShippingUsd} 
              onChange={e => /^[\d.,]*$/.test(e.target.value) && setTotalShippingUsd(e.target.value)} 
              className="w-full bg-white border border-gray-300 rounded-lg p-3 pl-12 focus:ring-2 focus:ring-emerald-500 outline-none font-medium text-gray-900" 
              placeholder="0.00" 
            />
          </div>
        </div>

        {/* Total Impuestos */}
        <div>
          <div className="flex justify-between items-center mb-2">
             <label className="block text-sm font-bold text-gray-700">Total Impuestos (USD)</label>
             <button 
               onClick={estimateTaxes}
               className="text-[10px] bg-blue-50 text-blue-600 px-2 py-1 rounded hover:bg-blue-100 flex items-center gap-1"
               title="Estimar 75% sobre Mercadería + Flete"
             >
               <Wand2 size={10} /> Estimar 75%
             </button>
          </div>
          <div className="relative">
            <span className="absolute left-3 top-3 text-gray-500 font-bold">USD</span>
            <input 
              type="text" 
              inputMode="decimal"
              value={totalTaxUsd} 
              onChange={e => /^[\d.,]*$/.test(e.target.value) && setTotalTaxUsd(e.target.value)} 
              className="w-full bg-white border border-gray-300 rounded-lg p-3 pl-12 focus:ring-2 focus:ring-emerald-500 outline-none font-medium text-gray-900" 
              placeholder="0.00" 
            />
          </div>
        </div>
      </div>

      {/* Items Grid */}
      <div className="bg-white rounded-xl shadow-md border border-gray-200 overflow-hidden">
        <div className="p-5 border-b border-gray-200 flex justify-between items-center bg-gray-50">
          <h3 className="font-bold text-gray-800 flex items-center gap-2 text-lg">
            <Calculator size={20} className="text-emerald-600"/> Detalle de Productos
          </h3>
          <div className="text-sm text-gray-700 bg-white px-3 py-1 rounded-md border border-gray-200 shadow-sm">
            Subtotal: <span className="font-bold text-emerald-600 text-lg ml-1">${totalGoodsUsd.toFixed(2)}</span>
          </div>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-100 text-slate-700 uppercase text-xs font-bold tracking-wider">
              <tr>
                <th className="px-4 py-4 w-12 text-center"></th>
                <th className="px-4 py-4 min-w-[180px]">Producto</th>
                <th className="px-4 py-4 w-24">Cant.</th>
                <th className="px-4 py-4 w-36">Precio Unit (USD)</th>
                <th className="px-4 py-4 w-32">% Margen</th>
                <th className="px-4 py-4 w-36">ML Flete (ARS)</th>
                <th className="px-4 py-4 w-16 text-center"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {items.map((item) => (
                <tr key={item.tempId} className="hover:bg-emerald-50/50 transition-colors">
                  <td className="px-4 py-3 text-center">
                    {item.productImageUrl ? (
                      <img src={item.productImageUrl} alt="" className="w-10 h-10 object-cover rounded-md border border-gray-200" />
                    ) : (
                      <div className="w-10 h-10 bg-gray-100 rounded-md border border-gray-200 flex items-center justify-center text-gray-300">
                        <ImageIcon size={16} />
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-bold text-gray-900 text-base">{item.productCode}</div>
                    <div className="text-gray-500 text-xs uppercase tracking-wide">{item.productName}</div>
                  </td>
                  <td className="px-4 py-3">
                    <input 
                      type="text"
                      inputMode="numeric"
                      value={item.quantity}
                      onChange={(e) => updateItem(item.tempId, 'quantity', e.target.value)}
                      className="w-full bg-white border border-gray-300 rounded-md p-2 text-center focus:ring-2 focus:ring-blue-500 outline-none font-medium text-gray-900"
                      placeholder="0"
                    />
                  </td>
                  <td className="px-4 py-3">
                    <div className="relative">
                       <input 
                        type="text"
                        inputMode="decimal" 
                        value={item.unitPriceUsd}
                        onChange={(e) => updateItem(item.tempId, 'unitPriceUsd', e.target.value)}
                        className="w-full bg-white border border-gray-300 rounded-md p-2 pl-6 focus:ring-2 focus:ring-blue-500 outline-none font-medium text-gray-900"
                        placeholder="0.00"
                      />
                      <span className="absolute left-2 top-2 text-gray-400 text-xs">$</span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="relative">
                      <input 
                        type="text"
                        inputMode="decimal"
                        value={item.desiredMarginPercentage}
                        onChange={(e) => updateItem(item.tempId, 'desiredMarginPercentage', e.target.value)}
                        className="w-full bg-white border border-gray-300 rounded-md p-2 pr-6 text-right focus:ring-2 focus:ring-blue-500 outline-none font-medium text-gray-900"
                        placeholder="60"
                      />
                      <span className="absolute right-2 top-2 text-gray-400 text-xs">%</span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="relative">
                      <input 
                        type="text"
                        inputMode="decimal"
                        value={item.mlFixedShippingCostArs}
                        onChange={(e) => updateItem(item.tempId, 'mlFixedShippingCostArs', e.target.value)}
                        className="w-full bg-white border border-gray-300 rounded-md p-2 pl-6 focus:ring-2 focus:ring-blue-500 outline-none font-medium text-gray-900"
                        placeholder="0"
                      />
                       <span className="absolute left-2 top-2 text-gray-400 text-xs">$</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <button onClick={() => removeItem(item.tempId)} className="text-slate-400 hover:text-red-600 p-2 rounded-full hover:bg-red-50 transition-colors">
                      <Trash2 size={18} />
                    </button>
                  </td>
                </tr>
              ))}
              {items.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-gray-400 italic">
                    No hay productos en esta compra.<br/>
                    Usa el botón de abajo para comenzar.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="p-5 border-t border-gray-200 bg-gray-50">
          <button onClick={handleAddItem} className="w-full py-3 border-2 border-dashed border-gray-300 rounded-xl text-gray-600 hover:border-emerald-500 hover:text-emerald-700 hover:bg-emerald-50 transition-all flex justify-center items-center gap-2 font-bold text-sm uppercase tracking-wide">
            <Plus size={20} /> Agregar Producto
          </button>
        </div>
      </div>

      {/* Product Selection Modal */}
      {showProductSearch && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg overflow-hidden transform transition-all">
            <div className="p-4 border-b flex justify-between items-center bg-gray-50">
              <h3 className="font-bold text-lg text-gray-800">Seleccionar Producto</h3>
              <button onClick={() => { setShowProductSearch(false); setIsCreatingProduct(false); }} className="text-gray-500 hover:text-gray-800">
                <X size={24} />
              </button>
            </div>
            
            {!isCreatingProduct ? (
              <>
                <div className="p-5">
                  <div className="relative mb-4">
                    <Search className="absolute left-3 top-3 text-gray-400" size={20} />
                    <input 
                      type="text" 
                      placeholder="Buscar por nombre o código..." 
                      className="w-full bg-white border border-gray-300 rounded-lg pl-10 p-3 focus:ring-2 focus:ring-emerald-500 outline-none text-gray-900"
                      value={searchTerm}
                      onChange={e => setSearchTerm(e.target.value)}
                      autoFocus
                    />
                  </div>
                  <div className="max-h-64 overflow-y-auto space-y-2 pr-1">
                    {filteredProducts.map(p => (
                      <div key={p.id} onClick={() => selectProduct(p)} className="p-3 border border-gray-100 rounded-lg hover:bg-emerald-50 hover:border-emerald-200 cursor-pointer flex justify-between items-center transition-all group">
                        <div className="flex items-center gap-3">
                           {p.imageUrl ? (
                             <img src={p.imageUrl} className="w-10 h-10 object-cover rounded bg-gray-100" alt="" />
                           ) : (
                             <div className="w-10 h-10 bg-gray-100 rounded flex items-center justify-center text-gray-300">
                               <ImageIcon size={16} />
                             </div>
                           )}
                           <div>
                             <div className="font-bold text-gray-800 group-hover:text-emerald-700">{p.code}</div>
                             <div className="text-sm text-gray-500">{p.name}</div>
                           </div>
                        </div>
                        <Plus size={18} className="text-gray-300 group-hover:text-emerald-600" />
                      </div>
                    ))}
                    {filteredProducts.length === 0 && (
                      <div className="text-center py-8">
                        <p className="text-gray-400 mb-2">No se encontró el producto.</p>
                      </div>
                    )}
                  </div>
                </div>
                <div className="p-4 border-t bg-gray-50">
                  <button onClick={() => setIsCreatingProduct(true)} className="w-full bg-slate-800 text-white py-3 rounded-lg hover:bg-slate-900 font-medium shadow-lg shadow-slate-300/50 transition-all">
                    Crear Nuevo Producto
                  </button>
                </div>
              </>
            ) : (
              <div className="p-6 space-y-4">
                 <div>
                   <label className="block text-sm font-bold text-gray-700 mb-1">Código</label>
                   <input type="text" className="w-full bg-white border border-gray-300 rounded-lg p-3 focus:ring-2 focus:ring-emerald-500 outline-none text-gray-900" value={newProductData.code} onChange={e => setNewProductData({...newProductData, code: e.target.value})} autoFocus />
                 </div>
                 <div>
                   <label className="block text-sm font-bold text-gray-700 mb-1">Nombre</label>
                   <input type="text" className="w-full bg-white border border-gray-300 rounded-lg p-3 focus:ring-2 focus:ring-emerald-500 outline-none text-gray-900" value={newProductData.name} onChange={e => setNewProductData({...newProductData, name: e.target.value})} />
                 </div>
                 <div className="flex gap-3 pt-4">
                   <button onClick={() => setIsCreatingProduct(false)} className="flex-1 px-4 py-3 border border-gray-300 rounded-lg hover:bg-gray-50 font-medium text-gray-700">Volver</button>
                   <button onClick={createAndSelectProduct} className="flex-1 px-4 py-3 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 font-medium shadow-md">Crear y Agregar</button>
                 </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};