import { BrowserRouter, Route, Routes } from 'react-router-dom'
import MarketPage from './pages/MarketPage.jsx'
import ShopPage from './pages/ShopPage.jsx'
import BookStallPage from './pages/BookStallPage.jsx'
import SellPage from './pages/SellPage.jsx'
import ManageShopPage from './pages/ManageShopPage.jsx'
import NotFoundPage from './pages/NotFoundPage.jsx'
import ShopsPage from './pages/ShopsPage.jsx'
import {
  AboutPage,
  ContactPage,
  FaqPage,
  HowItWorksPage,
  PrivacyPage,
  SellerTermsPage,
  TermsPage,
} from './pages/info/InfoPages.jsx'
import ScrollToTop from './components/ScrollToTop.jsx'

export default function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<MarketPage />} />
        <Route path="/shops" element={<ShopsPage />} />
        <Route path="/shop/:shopId" element={<ShopPage />} />
        <Route path="/book" element={<BookStallPage />} />
        <Route path="/sell" element={<SellPage />} />
        <Route path="/sell/shop/:shopId" element={<ManageShopPage />} />
        <Route path="/sell/terms" element={<SellerTermsPage />} />
        <Route path="/how-it-works" element={<HowItWorksPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/faq" element={<FaqPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/terms" element={<TermsPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  )
}
