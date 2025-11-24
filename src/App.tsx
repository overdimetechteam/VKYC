import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Landing from "./pages/Landing";
import CustomerLogin from "./pages/CustomerLogin";
import AgentLogin from "./pages/AgentLogin";
import OTPVerify from "./pages/customer/OTPVerify";
import CustomerDashboard from "./pages/customer/Dashboard";
import Documents from "./pages/customer/Documents";
import Booking from "./pages/customer/Booking";
import CustomerVideoCall from "./pages/customer/VideoCall";
import AgentDashboard from "./pages/agent/Dashboard";
import AgentVideoCall from "./pages/agent/VideoCall";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/customer-login" element={<CustomerLogin />} />
          <Route path="/agent-login" element={<AgentLogin />} />
          <Route path="/customer/otp-verify" element={<OTPVerify />} />
          <Route path="/customer/dashboard" element={<CustomerDashboard />} />
          <Route path="/customer/documents" element={<Documents />} />
          <Route path="/customer/booking" element={<Booking />} />
          <Route path="/customer/video-call" element={<CustomerVideoCall />} />
          <Route path="/agent/dashboard" element={<AgentDashboard />} />
          <Route path="/agent/video-call" element={<AgentVideoCall />} />
          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
