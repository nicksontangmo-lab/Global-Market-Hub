import React, { Suspense, lazy } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from '../components/common/ProtectedRoute';
import LoadingSpinner from '../components/common/LoadingSpinner';
const Catalogue=lazy(()=>import('../pages/buyer/Catalogue'));
const ProductDetails=lazy(()=>import('../pages/buyer/ProductDetails'));
const BuyerEnquiries=lazy(()=>import('../pages/buyer/BuyerEnquiries'));
const Cart=lazy(()=>import('../pages/buyer/Cart'));
const RoleAuth=lazy(()=>import('../shared/RoleAuth'));
const SellerProducts=lazy(()=>import('../pages/seller/SellerProducts'));
const SellerDashboard=lazy(()=>import('../pages/seller/SellerDashboard'));
const SellerProductForm=lazy(()=>import('../pages/seller/SellerProductForm'));
const SellerSales=lazy(()=>import('../pages/seller/SellerSales'));
const SellerCommissions=lazy(()=>import('../pages/seller/SellerCommissions'));
const SellerProfile=lazy(()=>import('../pages/seller/SellerProfile'));
const SellerEnquiries=lazy(()=>import('../pages/seller/SellerEnquiries'));
const AdminDashboard=lazy(()=>import('../pages/admin/AdminDashboard'));
const AdminWorkspace=lazy(()=>import('../pages/admin/AdminWorkspace'));
const AdminSellers=lazy(()=>import('../pages/admin/AdminSellers'));
const AdminEnquiries=lazy(()=>import('../pages/admin/AdminEnquiries'));
const AdminSales=lazy(()=>import('../pages/admin/AdminSales'));
const NotFound=lazy(()=>import('../pages/errors/NotFound'));
const PrivacyPolicy=lazy(()=>import('../pages/errors/PrivacyPolicy'));
const PasswordRecovery=lazy(()=>import('../pages/errors/PasswordRecovery'));
const BuyerAccount=lazy(()=>import('../pages/buyer/BuyerAccount'));
const FAQ=lazy(()=>import('../pages/info/FAQ'));
const HowItWorks=lazy(()=>import('../pages/info/HowItWorks'));

export default function AppRoutes({ session, profile }) {
  return <Suspense fallback={<div className="section route-loading"><LoadingSpinner label="Loading page..."/></div>}><Routes>
    <Route path="/" element={<Catalogue/>}/>
    <Route path="/catalogue" element={<Catalogue/>}/>
    <Route path="/products/:id" element={<ProductDetails/>}/>
    <Route path="/account" element={<AccountEntry/>}/>
    <Route path="/forgot-password" element={<PasswordRecovery/>}/>
    <Route path="/reset-password" element={<PasswordRecovery reset/>}/>
    <Route path="/privacy" element={<PrivacyPolicy/>}/>
    <Route path="/faq" element={<FAQ/>}/>
    <Route path="/how-it-works" element={<HowItWorks/>}/>
    <Route path="/enquiries" element={<BuyerEnquiries/>}/>
    <Route path="/cart" element={<Cart session={session}/>}/>
    <Route path="/buyer" element={<Navigate to="/catalogue" replace/>}/>
    <Route path="/seller/login" element={<RoleAuth role="seller"/>}/>
    <Route path="/seller/register" element={<RoleAuth role="seller" register/>}/>
    <Route path="/admin/login" element={<RoleAuth role="admin"/>}/>
    <Route path="/seller" element={<ProtectedRoute session={session} profile={profile} allowedRoles={['seller']}><SellerDashboard profile={profile}/></ProtectedRoute>}/>
    <Route path="/seller/products" element={<ProtectedRoute session={session} profile={profile} allowedRoles={['seller']}><SellerProducts session={session} profile={profile}/></ProtectedRoute>}/>
    <Route path="/seller/products/new" element={<ProtectedRoute session={session} profile={profile} allowedRoles={['seller']}><SellerProductForm session={session} profile={profile}/></ProtectedRoute>}/>
    <Route path="/seller/products/:id/edit" element={<ProtectedRoute session={session} profile={profile} allowedRoles={['seller']}><SellerProductForm session={session} profile={profile}/></ProtectedRoute>}/>
    <Route path="/seller/sales" element={<ProtectedRoute session={session} profile={profile} allowedRoles={['seller']}><SellerSales profile={profile}/></ProtectedRoute>}/>
    <Route path="/seller/commissions" element={<ProtectedRoute session={session} profile={profile} allowedRoles={['seller']}><SellerCommissions profile={profile}/></ProtectedRoute>}/>
    <Route path="/seller/profile" element={<ProtectedRoute session={session} profile={profile} allowedRoles={['seller']}><SellerProfile profile={profile}/></ProtectedRoute>}/>
    <Route path="/seller/enquiries" element={<ProtectedRoute session={session} profile={profile} allowedRoles={['seller']}><SellerEnquiries profile={profile}/></ProtectedRoute>}/>
    <Route path="/admin" element={<ProtectedRoute session={session} profile={profile} allowedRoles={['admin','sub_admin']}><AdminDashboard profile={profile}/></ProtectedRoute>}/>
    <Route path="/admin/sellers" element={<ProtectedRoute session={session} profile={profile} allowedRoles={['admin','sub_admin']}><AdminSellers profile={profile}/></ProtectedRoute>}/>
    <Route path="/admin/enquiries" element={<ProtectedRoute session={session} profile={profile} allowedRoles={['admin','sub_admin']}><AdminEnquiries profile={profile}/></ProtectedRoute>}/>
    <Route path="/admin/sales/new" element={<ProtectedRoute session={session} profile={profile} allowedRoles={['admin','sub_admin']}><AdminSales create profile={profile}/></ProtectedRoute>}/>
    <Route path="/admin/sales" element={<ProtectedRoute session={session} profile={profile} allowedRoles={['admin','sub_admin']}><AdminSales profile={profile}/></ProtectedRoute>}/>
    <Route path="/admin/:section" element={<ProtectedRoute session={session} profile={profile} allowedRoles={['admin','sub_admin']}><AdminWorkspace profile={profile}/></ProtectedRoute>}/>
    <Route path="*" element={<NotFound/>}/>
  </Routes></Suspense>;
}

function AccountEntry() {
  const [params] = useSearchParams();
  return params.get('mode') === 'register'
    ? <Navigate to="/seller/register" replace />
    : <BuyerAccount />;
}
