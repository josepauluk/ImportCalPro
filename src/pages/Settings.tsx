import React, { useState } from 'react';
import { useStore } from '../store';
import { Save } from 'lucide-react';

export const SettingsPage: React.FC = () => {
  const { settings, updateSettings } = useStore();
  // Use strings for inputs to allow comfortable decimal typing
  const [dollarRate, setDollarRate] = useState(settings.currentDollarRate.toString());
  const [vatRate, setVatRate] = useState((settings.defaultVatRate * 100).toString());

  const handleSave = () => {
    const parsedDollar = parseFloat(dollarRate.replace(',', '.'));
    const parsedVat = parseFloat(vatRate.replace(',', '.'));

    if (isNaN(parsedDollar) || isNaN(parsedVat)) {
      alert("Por favor ingresa valores numéricos válidos.");
      return;
    }

    updateSettings({
      ...settings,
      currentDollarRate: parsedDollar,
      defaultVatRate: parsedVat / 100
    });
    alert('Configuración actualizada correctamente.');
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <h2 className="text-2xl font-bold text-gray-800">Configuración Global</h2>
      
      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 space-y-6">
        
        <div>
          <h3 className="text-lg font-semibold text-gray-700 mb-4 border-b pb-2">Valores de Mercado</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Cotización Dólar Hoy (Venta)
              </label>
              <p className="text-xs text-gray-500 mb-2">
                Esta cotización se usa para calcular todos los precios de venta en pesos al momento.
              </p>
              <div className="relative">
                <span className="absolute left-3 top-2 text-gray-500">$</span>
                <input 
                  type="text" 
                  inputMode="decimal"
                  value={dollarRate} 
                  onChange={e => /^[\d.,]*$/.test(e.target.value) && setDollarRate(e.target.value)}
                  className="w-full bg-white border border-gray-300 rounded-md p-2 pl-8 focus:ring-2 focus:ring-blue-500 outline-none font-bold text-lg text-gray-900" 
                />
              </div>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                IVA (%)
              </label>
              <p className="text-xs text-gray-500 mb-2">
                Porcentaje de Impuesto al Valor Agregado por defecto.
              </p>
              <div className="relative">
                <input 
                  type="text" 
                  inputMode="decimal"
                  value={vatRate} 
                  onChange={e => /^[\d.,]*$/.test(e.target.value) && setVatRate(e.target.value)}
                  className="w-full bg-white border border-gray-300 rounded-md p-2 pr-8 focus:ring-2 focus:ring-blue-500 outline-none text-gray-900" 
                />
                <span className="absolute right-3 top-2 text-gray-500">%</span>
              </div>
            </div>
          </div>
        </div>

        <div className="pt-4 border-t">
          <button 
            onClick={handleSave}
            className="w-full bg-slate-900 text-white py-3 rounded-lg hover:bg-slate-800 transition-colors flex justify-center items-center gap-2 font-medium"
          >
            <Save size={18} /> Guardar Cambios
          </button>
        </div>

      </div>
    </div>
  );
};