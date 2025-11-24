import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useStore } from '../store';
import { formatCurrency } from '../utils';
import { ArrowLeft, Calculator, RefreshCw, Edit2, Save, X } from 'lucide-react';
import { Purchase } from '../types';

export const PurchaseDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { purchases, products, settings, updatePurchase } = useStore();
  const [useCurrentDollar, setUseCurrentDollar] = useState(false);

  // Edit Mode State
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({
    date: '',
    receptionDate: '',
    purchaseDollarRate: '',
    totalShippingCostUsd: '',
    totalTaxCostUsd: ''
  });

  const purchase = purchases.find(p => p.id === id);

  useEffect(() => {
    if (purchase) {
      setEditForm({
        date: purchase.date,
        receptionDate: purchase.receptionDate || '',
        purchaseDollarRate: purchase.purchaseDollarRate.toString(),
        totalShippingCostUsd: purchase.totalShippingCostUsd.toString(),
        totalTaxCostUsd: purchase.totalTaxCostUsd.toString()
      });
    }
  }, [purchase]);

  if (!purchase) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-gray-500">
        <p className="text-xl mb-4">Compra no encontrada</p>
        <button onClick={() => navigate('/purchases')} className="text-blue-600 hover:underline">
          Volver al historial
        </button>
      </div>
    );
  }

  // Active Dollar Rate Selection
  const activeDollarRate = useCurrentDollar ? settings.currentDollarRate : purchase.purchaseDollarRate;
  const isDifferentRate = purchase.purchaseDollarRate !== settings.currentDollarRate;

  // Calculate global totals
  const totalGoodsUsd = purchase.totalGoodsCostUsd;

  const handleSaveEdit = () => {
    // Parse values
    const newDollarRate = parseFloat(editForm.purchaseDollarRate.replace(',', '.')) || 0;
    const newShipping = parseFloat(editForm.totalShippingCostUsd.replace(',', '.')) || 0;
    const newTax = parseFloat(editForm.totalTaxCostUsd.replace(',', '.')) || 0;

    if (newDollarRate <= 0) {
      alert("La cotización del dólar no puede ser 0");
      return;
    }

    // Re-Proration Logic
    // We need to redistribute the new shipping and tax totals across the existing items
    const newItems = purchase.items.map(item => {
       const itemTotalGoods = item.unitPriceUsd * item.quantity;
       const percentOfTotal = totalGoodsUsd > 0 ? itemTotalGoods / totalGoodsUsd : 0;
       
       const unitShipping = (newShipping * percentOfTotal) / item.quantity;
       const unitTax = (newTax * percentOfTotal) / item.quantity;
       const unitTotal = item.unitPriceUsd + unitShipping + unitTax;

       return {
         ...item,
         unitShippingCostUsd: unitShipping,
         unitTaxCostUsd: unitTax,
         unitTotalCostUsd: unitTotal,
         unitTotalCostArs: unitTotal * newDollarRate, // Recalculate ARS cost based on NEW specific rate
       };
    });

    const updatedPurchase: Purchase = {
      ...purchase,
      date: editForm.date,
      receptionDate: editForm.receptionDate,
      purchaseDollarRate: newDollarRate,
      totalShippingCostUsd: newShipping,
      totalTaxCostUsd: newTax,
      totalTaxCostArs: newTax * newDollarRate,
      items: newItems
    };

    updatePurchase(updatedPurchase);
    setIsEditing(false);
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    // Reset form
    if (purchase) {
      setEditForm({
        date: purchase.date,
        receptionDate: purchase.receptionDate || '',
        purchaseDollarRate: purchase.purchaseDollarRate.toString(),
        totalShippingCostUsd: purchase.totalShippingCostUsd.toString(),
        totalTaxCostUsd: purchase.totalTaxCostUsd.toString()
      });
    }
  };

  return (
    <div className="space-y-6 pb-20">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => navigate('/purchases')} 
            className="p-2 hover:bg-gray-200 rounded-full transition-colors text-gray-600"
          >
            <ArrowLeft size={24} />
          </button>
          <div>
            <h2 className="text-2xl font-bold text-gray-800">Planilla de Cálculo #{purchase.id}</h2>
            <p className="text-gray-500 text-sm">Vista detallada estilo Excel</p>
          </div>
        </div>
        
        {/* Actions */}
        <div className="flex items-center gap-3">
            {!isEditing && (
              <div className="bg-white p-1.5 rounded-lg border border-gray-200 flex items-center shadow-sm">
                <button 
                  onClick={() => setUseCurrentDollar(false)}
                  className={`px-3 py-2 text-xs font-bold rounded-md transition-all ${!useCurrentDollar ? 'bg-slate-800 text-white shadow' : 'text-gray-500 hover:bg-gray-50'}`}
                >
                  Histórico ({formatCurrency(purchase.purchaseDollarRate, 'ARS')})
                </button>
                <button 
                  onClick={() => setUseCurrentDollar(true)}
                  className={`px-3 py-2 text-xs font-bold rounded-md transition-all flex items-center gap-1 ${useCurrentDollar ? 'bg-blue-600 text-white shadow' : 'text-gray-500 hover:bg-gray-50'}`}
                >
                  <RefreshCw size={12} />
                  Actual ({formatCurrency(settings.currentDollarRate, 'ARS')})
                </button>
              </div>
            )}
            
            {!isEditing ? (
              <button 
                onClick={() => setIsEditing(true)}
                className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg font-bold flex items-center gap-2 shadow-sm transition-colors text-sm"
              >
                <Edit2 size={16} /> Editar Costos
              </button>
            ) : (
              <div className="flex items-center gap-2">
                 <button 
                  onClick={handleCancelEdit}
                  className="bg-white border border-gray-300 text-gray-700 hover:bg-gray-50 px-4 py-2 rounded-lg font-bold flex items-center gap-2 shadow-sm transition-colors text-sm"
                >
                  <X size={16} /> Cancelar
                </button>
                <button 
                  onClick={handleSaveEdit}
                  className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg font-bold flex items-center gap-2 shadow-sm transition-colors text-sm"
                >
                  <Save size={16} /> Guardar Cambios
                </button>
              </div>
            )}
        </div>
      </div>

      {/* Header Info Cards / Edit Form */}
      {isEditing ? (
        <div className="bg-white p-6 rounded-xl shadow-lg border-2 border-emerald-500 grid grid-cols-1 md:grid-cols-4 gap-4 animate-in fade-in zoom-in-95 duration-200">
           <div>
             <label className="block text-xs font-bold text-gray-500 mb-1">FECHA COMPRA</label>
             <input type="date" value={editForm.date} onChange={e => setEditForm({...editForm, date: e.target.value})} className="w-full border border-gray-300 rounded p-2 text-sm font-bold text-gray-800" />
           </div>
           <div>
             <label className="block text-xs font-bold text-gray-500 mb-1">DÓLAR COMPRA</label>
             <input type="text" value={editForm.purchaseDollarRate} onChange={e => /^[\d.,]*$/.test(e.target.value) && setEditForm({...editForm, purchaseDollarRate: e.target.value})} className="w-full border border-gray-300 rounded p-2 text-sm font-bold text-emerald-600" />
           </div>
           <div>
             <label className="block text-xs font-bold text-gray-500 mb-1">TOTAL FLETE (USD)</label>
             <input type="text" value={editForm.totalShippingCostUsd} onChange={e => /^[\d.,]*$/.test(e.target.value) && setEditForm({...editForm, totalShippingCostUsd: e.target.value})} className="w-full border border-gray-300 rounded p-2 text-sm font-bold text-gray-800" />
           </div>
           <div>
             <label className="block text-xs font-bold text-gray-500 mb-1">TOTAL IMPUESTOS (USD)</label>
             <input type="text" value={editForm.totalTaxCostUsd} onChange={e => /^[\d.,]*$/.test(e.target.value) && setEditForm({...editForm, totalTaxCostUsd: e.target.value})} className="w-full border border-gray-300 rounded p-2 text-sm font-bold text-gray-800" />
           </div>
           <div className="md:col-span-4 bg-yellow-50 text-yellow-800 text-xs p-2 rounded mt-2">
             <InfoIcon /> Al guardar, se recalcularán todos los costos unitarios y márgenes de los productos basándose en los nuevos totales ingresados.
           </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 bg-slate-800 text-white p-6 rounded-xl shadow-lg">
          <div>
             <p className="text-slate-400 text-xs uppercase font-bold">Fecha Compra</p>
             <p className="text-lg font-bold">{purchase.date}</p>
          </div>
          <div>
             <p className="text-slate-400 text-xs uppercase font-bold">Dólar Base Cálculo</p>
             <p className={`text-lg font-bold ${useCurrentDollar ? 'text-blue-400' : 'text-emerald-400'}`}>
               {formatCurrency(activeDollarRate, 'ARS')}
             </p>
             {useCurrentDollar && <span className="text-[10px] text-blue-200 bg-blue-900 px-1 rounded">COTIZACIÓN HOY</span>}
          </div>
          <div>
             <p className="text-slate-400 text-xs uppercase font-bold">Total Mercadería</p>
             <p className="text-lg font-bold">{formatCurrency(purchase.totalGoodsCostUsd, 'USD')}</p>
          </div>
          <div>
             <p className="text-slate-400 text-xs uppercase font-bold">Total Gastos (Flete+Imp)</p>
             <p className="text-lg font-bold text-orange-300">{formatCurrency(purchase.totalShippingCostUsd + purchase.totalTaxCostUsd, 'USD')}</p>
          </div>
        </div>
      )}
      
      {useCurrentDollar && isDifferentRate && !isEditing && (
        <div className="bg-blue-50 border border-blue-200 text-blue-800 p-3 rounded-lg text-sm flex items-center gap-2">
           <RefreshCw size={16} />
           <span>Viendo precios proyectados con la cotización actual. Estos valores deberían coincidir con el stock actual si esta fue la última compra.</span>
        </div>
      )}

      {/* Spreadsheet Table */}
      <div className={`bg-white rounded-xl shadow-md border border-gray-200 overflow-hidden flex flex-col ${isEditing ? 'opacity-50 pointer-events-none grayscale' : ''}`}>
        <div className="p-4 border-b border-gray-200 bg-gray-50 flex justify-between items-center">
            <h3 className="font-bold text-gray-800 flex items-center gap-2">
              <Calculator size={18} className="text-blue-600"/>
              Detalle de Costos y Precios
            </h3>
            <div className="text-xs text-gray-500 hidden md:block">
              Desliza horizontalmente para ver todas las columnas &rarr;
            </div>
        </div>
        
        <div className="overflow-x-auto w-full">
          <table className="w-full text-xs text-right border-collapse whitespace-nowrap">
            <thead className="bg-slate-100 text-slate-600 font-bold border-b border-slate-300">
              <tr className="divide-x divide-slate-300">
                {/* Product Info */}
                <th className="px-3 py-4 text-left min-w-[150px] sticky left-0 bg-slate-100 z-10 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.1)]">Producto</th>
                
                {/* Basic Entry */}
                <th className="px-2 py-4 bg-yellow-50/50">Cant.</th>
                <th className="px-2 py-4 bg-yellow-50/50">Precio Unit<br/>(USD)</th>
                <th className="px-2 py-4 bg-yellow-50/50 font-bold text-slate-800">Total USD</th>
                
                {/* Proration */}
                <th className="px-2 py-4 text-blue-600">% Sobre<br/>Total</th>
                <th className="px-2 py-4 text-slate-500">Envío U.<br/>(USD)</th>
                <th className="px-2 py-4 text-slate-500">Impuestos U.<br/>(USD)</th>
                
                {/* Costs */}
                <th className="px-2 py-4 bg-red-50 text-red-800 font-bold border-l border-red-100">Costo Total<br/>Unit (USD)</th>
                <th className="px-2 py-4 bg-red-100 text-red-900 font-bold border-r border-red-200 text-sm">Costo en $<br/>(ARS)</th>
                
                {/* Margin Calculation */}
                <th className="px-2 py-4">% Ganancia</th>
                <th className="px-2 py-4 text-gray-500">Precio + %<br/>(USD)</th>
                <th className="px-2 py-4 text-gray-500">IVA<br/>(USD)</th>
                <th className="px-2 py-4 bg-blue-50 font-bold text-blue-800 border-l border-blue-100">Precio Venta<br/>+ IVA (USD)</th>
                <th className="px-3 py-4 bg-blue-100 font-bold text-blue-900 border-r border-blue-200 text-sm">P. Sugerido<br/>(ARS)</th>
                <th className="px-3 py-4 bg-green-100 font-bold text-green-800 border-r border-green-200">Ganancia U.<br/>(ARS)</th>
                <th className="px-3 py-4 bg-green-200 font-bold text-green-900 border-r border-green-300">Ganancia<br/>Total (ARS)</th>

                {/* Mercado Libre */}
                <th className="px-2 py-4 bg-orange-50 text-orange-800">10% +<br/>(Base)</th>
                <th className="px-2 py-4 bg-orange-50 text-orange-800">Comisión ML<br/>({formatCurrency(purchase.items[0]?.mlCommissionPercentage || 0, 'ARS').replace('$','')}%)</th>
                <th className="px-2 py-4 bg-orange-50 text-orange-800">Envío ML</th>
                <th className="px-3 py-4 bg-orange-100 text-orange-900 font-bold text-sm">Total P. Venta<br/>ML (ARS)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {purchase.items.map((item, idx) => {
                const product = products.find(p => p.id === item.productId);
                
                // --- Logic mirroring the spreadsheet ---
                const quantity = item.quantity;
                const unitPriceUsd = item.unitPriceUsd;
                const totalItemUsd = unitPriceUsd * quantity;
                
                // Proration %
                const percentOfTotal = totalGoodsUsd > 0 ? totalItemUsd / totalGoodsUsd : 0;
                
                // Prorated Costs
                const unitShipping = item.unitShippingCostUsd;
                const unitTax = item.unitTaxCostUsd;
                
                // Cost Totals
                const unitTotalCostUsd = item.unitTotalCostUsd;
                // DYNAMIC CALCULATION: Apply active dollar rate
                const unitTotalCostArs = unitTotalCostUsd * activeDollarRate; 
                
                // Sales Logic
                const marginPercent = item.desiredMarginPercentage;
                const pricePlusMarginUsd = unitTotalCostUsd * (1 + marginPercent / 100);
                
                // VAT
                const vatRate = settings.defaultVatRate;
                const vatUsd = pricePlusMarginUsd * vatRate;
                
                // Price + VAT USD
                const priceSalesPlusVatUsd = pricePlusMarginUsd + vatUsd;
                
                // Suggested ARS - DYNAMIC
                const suggestedPriceArsRaw = priceSalesPlusVatUsd * activeDollarRate;
                const suggestedPriceArs = Math.ceil(suggestedPriceArsRaw / 10) * 10;
                
                // Unit Profit (As per user screenshot logic: Suggested ARS - Cost ARS)
                // Note: This ignores VAT remittance, but matches the "Ganancia U" column in the sample.
                const profitUnitArs = suggestedPriceArs - unitTotalCostArs;
                const profitTotalArs = profitUnitArs * quantity;

                // ML Logic
                const mlBufferBase = suggestedPriceArs * 1.10;
                const mlCommissionRate = item.mlCommissionPercentage / 100;
                const mlFixedShipping = item.mlFixedShippingCostArs;
                
                // ML Price Formula: (Base + Shipping) / (1 - Commission)
                const divisor = 1 - mlCommissionRate;
                const mlFinalPriceRaw = divisor > 0 ? (mlBufferBase + mlFixedShipping) / divisor : 0;
                const mlFinalPrice = Math.ceil(mlFinalPriceRaw / 100) * 100;
                
                const mlCommissionAmount = mlFinalPrice * mlCommissionRate;

                return (
                  <tr key={idx} className="hover:bg-blue-50/30 transition-colors divide-x divide-gray-100">
                    {/* Product */}
                    <td className="px-3 py-3 text-left font-medium text-gray-900 sticky left-0 bg-white shadow-[2px_0_5px_-2px_rgba(0,0,0,0.05)]">
                      <div>{product?.code}</div>
                      <div className="text-[10px] text-gray-500 truncate max-w-[120px]">{product?.name}</div>
                    </td>
                    
                    {/* Basic */}
                    <td className="px-2 py-3 bg-yellow-50/10">{quantity}</td>
                    <td className="px-2 py-3 bg-yellow-50/10 text-gray-600">{formatCurrency(unitPriceUsd, 'USD').replace('US', '')}</td>
                    <td className="px-2 py-3 font-bold text-gray-800 bg-yellow-50/20">{formatCurrency(totalItemUsd, 'USD').replace('US', '')}</td>
                    
                    {/* Proration */}
                    <td className="px-2 py-3 text-blue-600">{(percentOfTotal * 100).toFixed(3)}%</td>
                    <td className="px-2 py-3 text-gray-500">{formatCurrency(unitShipping, 'USD').replace('US', '')}</td>
                    <td className="px-2 py-3 text-gray-500">{formatCurrency(unitTax, 'USD').replace('US', '')}</td>
                    
                    {/* Costs */}
                    <td className="px-2 py-3 bg-red-50 text-red-800 font-bold border-l border-red-100">
                        {formatCurrency(unitTotalCostUsd, 'USD').replace('US', '')}
                    </td>
                    <td className="px-2 py-3 bg-red-100 text-red-900 font-bold border-r border-red-200">
                        {formatCurrency(unitTotalCostArs, 'ARS').replace('$', '')}
                    </td>
                    
                    {/* Sales Calculation */}
                    <td className="px-2 py-3">{marginPercent}%</td>
                    <td className="px-2 py-3 text-gray-500">{formatCurrency(pricePlusMarginUsd, 'USD').replace('US', '')}</td>
                    <td className="px-2 py-3 text-gray-400">{formatCurrency(vatUsd, 'USD').replace('US', '')}</td>
                    <td className="px-2 py-3 bg-blue-50 text-blue-800 font-bold border-l border-blue-100">
                        {formatCurrency(priceSalesPlusVatUsd, 'USD').replace('US', '')}
                    </td>
                    <td className="px-3 py-3 bg-blue-100 text-blue-900 font-bold border-r border-blue-200 text-sm">
                        {formatCurrency(suggestedPriceArs, 'ARS').replace('$', '')}
                    </td>
                    <td className="px-3 py-3 bg-green-100 text-green-800 font-bold border-r border-green-200">
                        {formatCurrency(profitUnitArs, 'ARS').replace('$', '')}
                    </td>
                    <td className="px-3 py-3 bg-green-200 text-green-900 font-bold border-r border-green-300">
                        {formatCurrency(profitTotalArs, 'ARS').replace('$', '')}
                    </td>

                    {/* Mercado Libre */}
                    <td className="px-2 py-3 bg-orange-50/30 text-gray-600">
                        {formatCurrency(mlBufferBase, 'ARS').replace('$', '')}
                    </td>
                    <td className="px-2 py-3 bg-orange-50/30 text-gray-600">
                        {formatCurrency(mlCommissionAmount, 'ARS').replace('$', '')}
                    </td>
                    <td className="px-2 py-3 bg-orange-50/30 text-gray-600">
                        {formatCurrency(mlFixedShipping, 'ARS').replace('$', '')}
                    </td>
                    <td className="px-3 py-3 bg-orange-100 text-orange-900 font-bold">
                        {formatCurrency(mlFinalPrice, 'ARS').replace('$', '')}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

// Helper Icon
const InfoIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-info inline mr-1"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>
);