import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import Landing from "./pages/Landing";
import CustomerLogin from "./pages/CustomerLogin";
import AgentLogin from "./pages/AgentLogin";
import AgentSignup from "./pages/AgentSignup";
import OTPVerify from "./pages/customer/OTPVerify";
import CustomerDashboard from "./pages/customer/Dashboard";
import Documents from "./pages/customer/Documents";
import Booking from "./pages/customer/Booking";
import CustomerVideoCall from "./pages/customer/VideoCall";
import AgentDashboard from "./pages/agent/Dashboard";
import AgentVideoCall from "./pages/agent/VideoCall";
import AgentCases from "./pages/agent/Cases";
import AgentSchedule from "./pages/agent/Schedule";
import CaseDetails from "./pages/agent/CaseDetails";
import AgentManagement from "./pages/admin/AgentManagement";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/customer-login" element={<CustomerLogin />} />
            <Route path="/agent-login" element={<AgentLogin />} />
            <Route path="/agent-signup" element={<AgentSignup />} />
            <Route path="/customer/otp-verify" element={<OTPVerify />} />
            <Route 
              path="/customer/dashboard" 
              element={
                <ProtectedRoute allowedRoles={['customer']}>
                  <CustomerDashboard />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/customer/documents" 
              element={
                <ProtectedRoute allowedRoles={['customer']}>
                  <Documents />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/customer/booking" 
              element={
                <ProtectedRoute allowedRoles={['customer']}>
                  <Booking />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/customer/video-call" 
              element={
                <ProtectedRoute allowedRoles={['customer']}>
                  <CustomerVideoCall />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/agent/dashboard" 
              element={
                <ProtectedRoute allowedRoles={['agent', 'admin']}>
                  <AgentDashboard />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/agent/video-call/:caseId" 
              element={
                <ProtectedRoute allowedRoles={['agent', 'admin']}>
                  <AgentVideoCall />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/agent/cases" 
              element={
                <ProtectedRoute allowedRoles={['agent', 'admin']}>
                  <AgentCases />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/agent/cases/:id" 
              element={
                <ProtectedRoute allowedRoles={['agent', 'admin']}>
                  <CaseDetails />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/agent/schedule" 
              element={
                <ProtectedRoute allowedRoles={['agent', 'admin']}>
                  <AgentSchedule />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/admin/agents" 
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AgentManagement />
                </ProtectedRoute>
              } 
            />
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
