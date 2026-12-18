// Facts about who runs Ahiwa and what selling costs.
// Anything left empty (or null) shows as "to be announced" on the site,
// so nothing is made up. Fill these in once they are decided.

export const SITE = {
  name: 'Ahiwa',
  meaning: 'Ahịa ụwa is Igbo for "market of the world".',
  operator: '', // the business that runs Ahiwa, as registered
  contactEmail: '', // e.g. hello@yourdomain
  contactWhatsApp: '', // digits with country code, e.g. 2348031234567
  location: '', // city or address shown on the Contact page
}

export const PRICING = {
  // Basic stalls are free during launch. These say for whom and for how long.
  freeSellerCount: null, // e.g. 100: the first 100 sellers
  freePeriod: '', // e.g. "6 months" or "until 30 June 2027"
  // Premium spots by the entrance and the main walkway.
  premiumMonthly: '', // e.g. "₦10,000 a month"
  // A cut of each sale, if one is ever added.
  commission: '', // e.g. "none during launch"
  // Naming a street after your shop, and opening a new section.
  streetNameMonthly: '',
  newSectionFee: '',
  // Discounts for paying ahead (these match the database setup).
  discounts: { 6: 10, 12: 20 },
  noticeDays: null, // days of notice before any price change
}
