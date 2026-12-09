import { Routes, Route } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import Login from './pages/Login.jsx'
import Register from './pages/Register.jsx';
import Dashboard from './pages/Dashboard.jsx'
import Drivers from './pages/Drivers.jsx'
import Orders from './pages/Orders.jsx'
import Clients from './pages/Clients.jsx'
import Vehicles from './pages/Vehicles.jsx'
import Pricing from './pages/Pricing.jsx'
import Users from './pages/Users.jsx'
import Profile from './pages/Profile.jsx'
import OrderDetail from './pages/OrderDetail.jsx';
import ClientDetail from './pages/ClientDetail.jsx';
import DriverDetail from './pages/DriverDetail.jsx';
import VehicleDetail from './pages/VehicleDetail.jsx';
import PricingDetail from './pages/PricingDetail.jsx';
import UserDetail from './pages/UserDetail.jsx';
import Landing from './pages/Landing.jsx';
import OrderRequest from './pages/OrderRequest.jsx';
import OrderRequests from './pages/OrderRequests.jsx';

function App() {
  return (
    <Routes>
      <Route path="/welcome" element={<Landing />} />
      <Route path="/request" element={<OrderRequest />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      <Route path="/" element={
        <ProtectedRoute>
          <Layout title="Dashboard"><Dashboard /></Layout>
        </ProtectedRoute>
      } />

      <Route path="/orders" element={
        <ProtectedRoute>
          <Layout title="Заказы"><Orders /></Layout>
        </ProtectedRoute>
      } />

      <Route path="/orders/:id" element={
        <ProtectedRoute>
          <Layout title="Заказ"><OrderDetail /></Layout>
        </ProtectedRoute>
      } />
      <Route path="/order-requests" element={
        <ProtectedRoute roles={['admin', 'manager']}>
          <Layout title="Заявки"><OrderRequests /></Layout>
        </ProtectedRoute>
      } />


      <Route path="/clients" element={
        <ProtectedRoute roles={['admin', 'manager']}>
          <Layout title="Клиенты"><Clients /></Layout>
        </ProtectedRoute>
      } />

      <Route path="/clients/:id" element={
        <ProtectedRoute roles={['admin', 'manager']}>
          <Layout title="Клиент"><ClientDetail /></Layout>
        </ProtectedRoute>
      } />

      <Route path="/drivers" element={
        <ProtectedRoute roles={['admin', 'manager']}>
          <Layout title="Водители"><Drivers /></Layout>
        </ProtectedRoute>
      } />

      <Route path="/drivers/:id" element={
        <ProtectedRoute roles={['admin', 'manager']}>
          <Layout title="Водитель"><DriverDetail /></Layout>
        </ProtectedRoute>
      } />

      <Route path="/vehicles" element={
        <ProtectedRoute roles={['admin', 'manager']}>
          <Layout title="Машины"><Vehicles /></Layout>
        </ProtectedRoute>
      } />

      <Route path="/vehicles/:id" element={
        <ProtectedRoute roles={['admin', 'manager']}>
          <Layout title="Машина"><VehicleDetail /></Layout>
        </ProtectedRoute>
      } />

      <Route path="/pricing" element={
        <ProtectedRoute roles={['admin', 'manager']}>
          <Layout title="Тарифы"><Pricing /></Layout>
        </ProtectedRoute>
      } />

      <Route path="/pricing/:id" element={
        <ProtectedRoute roles={['admin', 'manager']}>
          <Layout title="Тариф"><PricingDetail /></Layout>
        </ProtectedRoute>
      } />

      <Route path="/users" element={
        <ProtectedRoute roles={['admin']}>
          <Layout title="Пользователи"><Users /></Layout>
        </ProtectedRoute>
      } />

      <Route path="/users/:id" element={
        <ProtectedRoute roles={['admin']}>
          <Layout title="Пользователь"><UserDetail /></Layout>
        </ProtectedRoute>
      } />

      <Route path="/profile" element={
        <ProtectedRoute>
          <Layout title="Профиль"><Profile /></Layout>
        </ProtectedRoute>
      } />
    </Routes>
  );
}

export default App;