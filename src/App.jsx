import { Suspense, lazy } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import MarketPage from './pages/MarketPage.jsx'
import ShopPage from './pages/ShopPage.jsx'
import BookStallPage from './pages/BookStallPage.jsx'
import SellPage from './pages/SellPage.jsx'
import ManageShopPage from './pages/ManageShopPage.jsx'
import NotFoundPage from './pages/NotFoundPage.jsx'
import ShopsPage from './pages/ShopsPage.jsx'
import AdvertisePage from './pages/AdvertisePage.jsx'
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

// Only admins open this page, so it loads on its own when needed.
const AdminPage = lazy(() => import('./pages/AdminPage.jsx'))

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
        <Route path="/advertise" element={<AdvertisePage />} />
        <Route
          path="/admin"
          element={
            <Suspense fallback={<main className="page"><p className="muted">Opening the admin page…</p></main>}>
              <AdminPage />
            </Suspense>
          }
        />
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
