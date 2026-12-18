import { BrowserRouter, Route, Routes } from 'react-router-dom'
import MarketPage from './pages/MarketPage.jsx'
import ShopPage from './pages/ShopPage.jsx'
import BookStallPage from './pages/BookStallPage.jsx'
import NotFoundPage from './pages/NotFoundPage.jsx'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<MarketPage />} />
        <Route path="/shop/:shopId" element={<ShopPage />} />
        <Route path="/book" element={<BookStallPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  )
}
