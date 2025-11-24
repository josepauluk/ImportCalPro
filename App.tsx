import React from 'react';
import { HashRouter, Routes, Route } from 'react-router-dom';
import { StoreProvider } from './store';
import { Layout } from './components/Layout';
import { Dashboard } from './pages/Dashboard';
import { NewPurchase } from './pages/NewPurchase';
import { Inventory } from './pages/Inventory';
import { SettingsPage } from './pages/Settings';
import { PurchaseHistory } from './pages/PurchaseHistory';
import { PurchaseDetail } from './pages/PurchaseDetail';

const App: React.FC = () => {
  return (
    <StoreProvider>
      <HashRouter>
        <Layout>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/purchase/new" element={<NewPurchase />} />
            <Route path="/purchases" element={<PurchaseHistory />} />
            <Route path="/purchases/:id" element={<PurchaseDetail />} />
            <Route path="/inventory" element={<Inventory />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Routes>
        </Layout>
      </HashRouter>
    </StoreProvider>
  );
};

export default App;