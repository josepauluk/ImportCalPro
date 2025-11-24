import React from 'react';
import { useStore } from '../store';
import { formatCurrency } from '../utils';
import { TrendingUp, DollarSign, Package, ShoppingBag } from 'lucide-react';

export const Dashboard: React.FC = () => {
  const { inventory, purchases, settings } = useStore();

  // Calculate stats
  const totalStockCount = inventory.reduce((acc, item) => acc + item.totalStock, 0);
  const totalPurchases = purchases.length;
  const totalInventoryValueUsd = inventory.reduce((acc, item) => acc + (item.totalStock * item.lastCostUsd), 0);
  const totalInventoryValueArs = totalInventoryValueUsd * settings.currentDollarRate;

  const stats = [
    { 
      label: 'Cotización Dólar Hoy', 
      value: formatCurrency(settings.currentDollarRate, 'ARS').replace('$', ''), 
      sub: 'Usado para precios de venta',
      icon: DollarSign,
      color: 'bg-blue-500' 
    },
    { 
      label: 'Valor Stock (USD)', 
      value: formatCurrency(totalInventoryValueUsd, 'USD'), 
      sub: 'Costo de reposición',
      icon: TrendingUp,
      color: 'bg-emerald-500' 
    },
    { 
      label: 'Productos en Stock', 
      value: totalStockCount.toString(), 
      sub: `${inventory.length} items únicos`,
      icon: Package,
      color: 'bg-purple-500' 
    },
    { 
      label: 'Total Compras', 
      value: totalPurchases.toString(), 
      sub: 'Historial registrado',
      icon: ShoppingBag,
      color: 'bg-orange-500' 
    },
  ];

  return (
    <div className="space-y-6">
      <header className="mb-8">
        <h2 className="text-3xl font-bold text-gray-800">Panel de Control</h2>
        <p className="text-gray-500">Resumen general del negocio</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, idx) => (
          <div key={idx} className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 flex items-start justify-between hover:shadow-md transition-shadow">
            <div>
              <p className="text-sm font-medium text-gray-500 mb-1">{stat.label}</p>
              <h3 className="text-2xl font-bold text-gray-800">{stat.value}</h3>
              <p className="text-xs text-gray-400 mt-2">{stat.sub}</p>
            </div>
            <div className={`p-3 rounded-lg ${stat.color} text-white shadow-lg shadow-${stat.color}/30`}>
              <stat.icon size={24} />
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-8">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <h3 className="text-lg font-bold text-gray-800 mb-4">Acciones Rápidas</h3>
          <div className="space-y-3">
             <button 
               onClick={() => window.location.hash = '#/purchase/new'}
               className="w-full text-left px-4 py-3 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-lg font-medium transition-colors flex items-center gap-2"
             >
               <ShoppingBag size={18} /> Registrar Nueva Compra (China)
             </button>
             <button 
               onClick={() => window.location.hash = '#/inventory'}
               className="w-full text-left px-4 py-3 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg font-medium transition-colors flex items-center gap-2"
             >
               <Package size={18} /> Actualizar Precios de Venta
             </button>
          </div>
        </div>

        <div className="bg-gradient-to-br from-slate-900 to-slate-800 p-6 rounded-xl shadow-lg text-white">
          <h3 className="text-lg font-bold mb-2 flex items-center gap-2">
             <span className="bg-white/20 p-1 rounded text-xs">AI</span> Assistant
          </h3>
          <p className="text-slate-300 text-sm mb-6">
            ¿Necesitas ayuda para analizar tus costos o decidir qué productos reponer?
            Consulta con nuestra IA integrada.
          </p>
          <div className="bg-white/10 p-4 rounded-lg backdrop-blur-sm">
             <p className="text-xs text-slate-400 uppercase font-bold mb-2">Tip del día</p>
             <p className="text-sm">
               Mantén actualizado el valor del dólar "Blue" en Configuración para asegurar que tus precios de venta en pesos no queden desfasados ante la inflación.
             </p>
          </div>
        </div>
      </div>
    </div>
  );
};