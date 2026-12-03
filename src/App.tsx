import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { LanguageProvider } from "@/contexts/LanguageContext";
import AccessibilityMenu from "@/components/AccessibilityMenu";
import ScrollToTop from "@/components/ScrollToTop";
import ScrollIndicator from "@/components/ScrollIndicator";
import Purchase from "./pages/Purchase";
import BuyInsNew from "./pages/BuyInsNew";
import Tirosh from "./pages/Tirosh";
import Claim from "./pages/Claim";
import Foreigners from "./pages/Foreigners";
import Tourists from "./pages/Tourists";
import Annual from "./pages/Annual";
import InsuranceProposal from "./pages/InsuranceProposal";
import FAQ from "./pages/FAQ";
import Services from "./pages/Services";
import About from "./pages/About";
import Contact from "./pages/Contact";
import PrivacyPolicy from "./pages/PrivacyPolicy";
import TravelInsurance from "./pages/TravelInsurance";
import TravelPolicy from "./pages/TravelPolicy";
import VerifyIdentity from "./pages/VerifyIdentity";
import CarInsurance from "./pages/CarInsurance";
import HomeInsurance from "./pages/HomeInsurance";
import BusinessInsurance from "./pages/BusinessInsurance";
import BBQManager from "./pages/BBQManager";
import BBQMemberPage from "./pages/BBQMemberPage";
import FormsDownloads from "./pages/FormsDownloads";
import MockupV2 from "./pages/MockupV2";
import MockupPurchase from "./pages/MockupPurchase";
import PurchaseV2 from "./pages/PurchaseV2";
import NotFound from "./pages/NotFound";
import { lazy, Suspense } from "react";

// TravelSure Business (employee app + company management) - loaded only on /biz
const BizApp = lazy(() => import("./biz/BizApp"));
const BizManage = lazy(() => import("./biz/manage/BizManage"));
const BizAgency = lazy(() => import("./biz/agency/BizAgency"));

const queryClient = new QueryClient();

const AppContent = () => {
  const location = useLocation();
  const isBBQPage = location.pathname === "/bbq" || location.pathname === "/bbq/me" || location.pathname.startsWith("/kupa") || location.pathname === "/on-the-fire";
  const isBiz = location.pathname === "/biz" || location.pathname.startsWith("/biz/");
  
  return (
    <>
      {!isBBQPage && <AccessibilityMenu lift={isBiz && !location.pathname.startsWith("/biz/manage") && !location.pathname.startsWith("/biz/agency")} left={location.pathname.startsWith("/biz/manage") || location.pathname.startsWith("/biz/agency")} />}
      <ScrollToTop />
      {!isBiz && <ScrollIndicator />}
      <Routes>
        <Route path="/" element={<MockupV2 />} />
        <Route path="/purchase" element={<Purchase />} />
        <Route path="/buyinsnew" element={<BuyInsNew />} />
        <Route path="/tirosh" element={<Tirosh />} />
        <Route path="/claim" element={<Claim />} />
        <Route path="/Foreigners" element={<Foreigners />} />
        <Route path="/foreigners" element={<Foreigners />} />
        <Route path="/Tourists" element={<Tourists />} />
        <Route path="/tourists" element={<Tourists />} />
        <Route path="/Annual" element={<Annual />} />
        <Route path="/annual" element={<Annual />} />
        <Route path="/Insurance-Proposal" element={<InsuranceProposal />} />
        <Route path="/insurance-proposal" element={<InsuranceProposal />} />
        <Route path="/services" element={<Services />} />
        <Route path="/services/travel" element={<TravelInsurance />} />
        <Route path="/travel-policy" element={<TravelPolicy />} />
        <Route path="/verify-identity" element={<VerifyIdentity />} />
        <Route path="/services/car" element={<CarInsurance />} />
        <Route path="/services/home" element={<HomeInsurance />} />
        <Route path="/services/business" element={<BusinessInsurance />} />
        <Route path="/forms" element={<FormsDownloads />} />
        <Route path="/mockup-v2" element={<MockupV2 />} />
        <Route path="/mockup-purchase" element={<MockupPurchase />} />
        <Route path="/purchase-v2" element={<PurchaseV2 />} />
        <Route path="/about" element={<About />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/faq" element={<FAQ />} />
        <Route path="/privacy-policy" element={<PrivacyPolicy />} />
        <Route path="/on-the-fire" element={<BBQManager />} />
        <Route path="/bbq" element={<BBQManager />} />
        <Route path="/bbq/me" element={<BBQMemberPage />} />
        <Route path="/kupa" element={<BBQMemberPage />} />
        <Route path="/kupa/:slug" element={<BBQMemberPage />} />
        <Route path="/biz/manage/*" element={<Suspense fallback={null}><BizManage /></Suspense>} />
        <Route path="/biz/agency/*" element={<Suspense fallback={null}><BizAgency /></Suspense>} />
        <Route path="/biz/*" element={<Suspense fallback={null}><BizApp /></Suspense>} />
        {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </>
  );
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <LanguageProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <AppContent />
        </BrowserRouter>
      </TooltipProvider>
    </LanguageProvider>
  </QueryClientProvider>
);

export default App;
