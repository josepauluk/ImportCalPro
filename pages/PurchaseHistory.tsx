import React from 'react';
import { useStore } from '../store';
import { formatCurrency } from '../utils';
import { Eye } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export const PurchaseHistory: React.FC = () => {
  const { purchases } = useStore();
  const navigate = useNavigate();

  // Reverse sort to show newest first
  const sortedPurchases = [...purchases].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-gray-800">Historial de Compras</h2>
      
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <table className="w-full text-sm text-left">
            <thead className="bg-gray-50 text-gray-600 uppercase text-xs">
              <tr>
                <th className="px-6 py-3">Fecha</th>
                <th className="px-6 py-3">ID</th>
                <th className="px-6 py-3">Recepción</th>
                <th className="px-6 py-3">Cotización Dólar</th>
                <th className="px-6 py-3 text-right">Total Items</th>
                <th className="px-6 py-3 text-right">Total Gastado (USD)</th>
                <th className="px-6 py-3 text-center">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {sortedPurchases.map(p => {
                const totalSpend = p.totalGoodsCostUsd + p.totalShippingCostUsd + p.totalTaxCostUsd;
                return (
                  <tr key={p.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 font-medium">{p.date}</td>
                    <td className="px-6 py-4 text-gray-500">#{p.id}</td>
                    <td className="px-6 py-4">{p.receptionDate || '-'}</td>
                    <td className="px-6 py-4">{formatCurrency(p.purchaseDollarRate, 'ARS')}</td>
                    <td className="px-6 py-4 text-right">{p.items.reduce((acc, i) => acc + i.quantity, 0)}</td>
                    <td className="px-6 py-4 text-right font-bold text-emerald-600">{formatCurrency(totalSpend, 'USD')}</td>
                    <td className="px-6 py-4 text-center">
                      <button 
                        onClick={() => navigate(`/purchases/${p.id}`)}
                        className="p-2 text-blue-600 hover:bg-blue-50 rounded-full transition-colors"
                        title="Ver Detalles"
                      >
                        <Eye size={20} />
                      </button>
                    </td>
                  </tr>
                );
              })}
               {sortedPurchases.length === 0 && (
                <tr>
                  <td colSpan={7} className="text-center py-8 text-gray-500">No hay compras registradas.</td>
                </tr>
              )}
            </tbody>
        </table>
      </div>
    </div>
  );
};