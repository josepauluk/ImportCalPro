import React, { useState, useRef } from 'react';
import { useStore } from '../store';
import { calculateItemPricing, formatCurrency } from '../utils';
import { Search, Edit2, Check, X, Info, Image as ImageIcon, Upload } from 'lucide-react';

export const Inventory: React.FC = () => {
  const { inventory, settings, updateProductPrice, updateProductImage, updateStock } = useStore();
  const [searchTerm, setSearchTerm] = useState('');
  
  // State for Price Editing
  const [editingPriceId, setEditingPriceId] = useState<string | null>(null);
  const [tempPrice, setTempPrice] = useState<string>('');

  // State for Stock Editing
  const [editingStockId, setEditingStockId] = useState<string | null>(null);
  const [tempStock, setTempStock] = useState<string>('');

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [activeImageUploadId, setActiveImageUploadId] = useState<string | null>(null);

  // --- Price Handlers ---
  const handleEditPriceClick = (id: string, currentManual: number | null, suggested: number) => {
    setEditingPriceId(id);
    setTempPrice(currentManual ? currentManual.toString() : suggested.toString());
  };

  const handleSavePrice = (id: string) => {
    const price = parseFloat(tempPrice.replace(',', '.'));
    if (!isNaN(price)) {
      updateProductPrice(id, price);
    }
    setEditingPriceId(null);
  };

  // --- Stock Handlers ---
  const handleEditStockClick = (id: string, currentStock: number) => {
    setEditingStockId(id);
    setTempStock(currentStock.toString());
  };

  const handleSaveStock = (id: string) => {
    const stock = parseInt(tempStock.replace(',', '')); // Stock is usually integer
    if (!isNaN(stock)) {
      updateStock(id, stock);
    }
    setEditingStockId(null);
  };

  // --- Image Handlers ---
  const handleImageClick = (id: string) => {
    setActiveImageUploadId(id);
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && activeImageUploadId) {
      const reader = new FileReader();
      reader.onloadend = () => {
        // Resize image to save space
        const img = new Image();
        img.src = reader.result as string;
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const MAX_WIDTH = 150;
          const scaleSize = MAX_WIDTH / img.width;
          canvas.width = MAX_WIDTH;
          canvas.height = img.height * scaleSize;
          const ctx = canvas.getContext('2d');
          ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);
          const compressedBase64 = canvas.toDataURL('image/jpeg', 0.8);
          updateProductImage(activeImageUploadId, compressedBase64);
          setActiveImageUploadId(null);
        };
      };
      reader.readAsDataURL(file);
    }
  };

  const filteredInventory = inventory.filter(item => 
    item.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    item.code.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Stock y Precios de Venta</h2>
          <div className="flex items-center gap-2 mt-1">
             <span className="bg-emerald-100 text-emerald-800 text-xs px-2 py-1 rounded-full font-bold flex items-center gap-1">
               <Info size={12}/> Cotización Actual: {formatCurrency(settings.currentDollarRate, 'ARS')}
             </span>
             <p className="text-gray-400 text-xs">Base de cálculo para todos los precios</p>
          </div>
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-2.5 text-gray-400" size={18} />
          <input 
            type="text" 
            placeholder="Buscar producto..." 
            className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg w-full md:w-64 focus:ring-2 focus:ring-blue-500 outline-none bg-white text-gray-900"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {/* Hidden File Input */}
      <input 
        type="file" 
        ref={fileInputRef} 
        className="hidden" 
        accept="image/*" 
        onChange={handleFileChange} 
      />

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-800 text-white uppercase text-xs">
              <tr>
                <th className="px-4 py-3 w-16 text-center">Img</th>
                <th className="px-4 py-3">Código</th>
                <th className="px-4 py-3">Producto</th>
                <th className="px-4 py-3 text-right">Stock</th>
                <th className="px-4 py-3 text-right">Costo Max (USD)</th>
                <th className="px-4 py-3 text-right bg-blue-900/30">Sugerido (ARS)</th>
                <th className="px-4 py-3 text-right bg-yellow-900/30 w-48">Manual (ARS)</th>
                <th className="px-4 py-3 text-right bg-orange-900/30">Mercado Libre (ARS)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredInventory.map(item => {
                const pricing = calculateItemPricing(item, settings);
                const isEditingPrice = editingPriceId === item.id;
                const isEditingStock = editingStockId === item.id;

                return (
                  <tr key={item.id} className="hover:bg-gray-50 transition-colors">
                    {/* Image Column */}
                    <td className="px-4 py-3 text-center">
                      <div 
                        onClick={() => handleImageClick(item.id)}
                        className="w-10 h-10 rounded-md bg-gray-100 border border-gray-200 flex items-center justify-center cursor-pointer overflow-hidden relative group mx-auto"
                        title="Cambiar imagen"
                      >
                        {item.imageUrl ? (
                          <img src={item.imageUrl} alt={item.code} className="w-full h-full object-cover" />
                        ) : (
                          <ImageIcon size={20} className="text-gray-300" />
                        )}
                        <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                           <Upload size={14} className="text-white" />
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-3 font-medium text-gray-900">{item.code}</td>
                    <td className="px-4 py-3 text-gray-600">{item.name}</td>
                    
                    {/* Editable Stock */}
                    <td className="px-4 py-3 text-right font-bold text-gray-800 relative group">
                      {isEditingStock ? (
                        <div className="flex items-center justify-end gap-1">
                          <input 
                            type="text" 
                            inputMode="numeric"
                            value={tempStock} 
                            onChange={e => /^\d*$/.test(e.target.value) && setTempStock(e.target.value)}
                            className="w-16 p-1 text-right text-sm border border-blue-500 bg-white text-gray-900 rounded shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 font-bold"
                            autoFocus
                          />
                          <button onClick={() => handleSaveStock(item.id)} className="bg-green-100 text-green-700 hover:bg-green-200 p-1 rounded transition-colors"><Check size={14}/></button>
                          <button onClick={() => setEditingStockId(null)} className="bg-red-100 text-red-700 hover:bg-red-200 p-1 rounded transition-colors"><X size={14}/></button>
                        </div>
                      ) : (
                        <div className="flex items-center justify-end gap-2">
                          <span>{item.totalStock}</span>
                          <button 
                            onClick={() => handleEditStockClick(item.id, item.totalStock)}
                            className="opacity-0 group-hover:opacity-100 text-gray-400 hover:text-blue-600 transition-opacity p-1"
                          >
                            <Edit2 size={14} />
                          </button>
                        </div>
                      )}
                    </td>

                    <td className="px-4 py-3 text-right text-gray-500">
                      {formatCurrency(pricing.baseCostUsd, 'USD')}
                    </td>
                    
                    {/* Suggested */}
                    <td className="px-4 py-3 text-right bg-blue-50 font-medium text-blue-700 border-l border-blue-100">
                      {formatCurrency(pricing.suggestedPriceArs, 'ARS')}
                    </td>

                    {/* Manual Override */}
                    <td className="px-4 py-3 text-right bg-yellow-50 border-l border-yellow-100">
                      {isEditingPrice ? (
                        <div className="flex items-center justify-end gap-1">
                          <input 
                            type="text" 
                            inputMode="decimal"
                            value={tempPrice} 
                            onChange={e => /^[\d.,]*$/.test(e.target.value) && setTempPrice(e.target.value)}
                            className="w-28 p-2 text-right text-sm border border-blue-500 bg-white text-gray-900 rounded shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 font-bold"
                            autoFocus
                          />
                          <button onClick={() => handleSavePrice(item.id)} className="bg-green-100 text-green-700 hover:bg-green-200 p-2 rounded transition-colors"><Check size={16}/></button>
                          <button onClick={() => setEditingPriceId(null)} className="bg-red-100 text-red-700 hover:bg-red-200 p-2 rounded transition-colors"><X size={16}/></button>
                        </div>
                      ) : (
                        <div className="group flex items-center justify-end gap-2">
                          <span className={`font-bold ${pricing.manualPriceArs ? 'text-gray-900' : 'text-gray-400 italic'}`}>
                            {pricing.manualPriceArs ? formatCurrency(pricing.manualPriceArs, 'ARS') : '-'}
                          </span>
                          <button 
                            onClick={() => handleEditPriceClick(item.id, pricing.manualPriceArs, pricing.suggestedPriceArs)}
                            className="opacity-0 group-hover:opacity-100 text-gray-400 hover:text-blue-600 transition-opacity p-1"
                          >
                            <Edit2 size={14} />
                          </button>
                        </div>
                      )}
                    </td>

                    {/* Mercado Libre */}
                    <td className="px-4 py-3 text-right bg-orange-50 font-bold text-orange-700 border-l border-orange-100">
                       {formatCurrency(pricing.calculatedMlPriceArs, 'ARS')}
                    </td>
                  </tr>
                );
              })}
              {filteredInventory.length === 0 && (
                <tr>
                  <td colSpan={8} className="text-center py-8 text-gray-500">No hay productos en inventario. Registra una compra primero.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};