// Content sourced from davatbeverages.com (checked 4 Dec 2026).
// Anything not confirmed there is flagged `verify: true` and shows a small "to verify" tag.

export const nav = [
  { label: 'Our Brands', href: '/brands', mega: true },
  { label: 'Our Story', href: '/about' },
  { label: 'Quality', href: '/quality' },
  { label: 'Our Reach', href: '/reach' },
  { label: 'Sustainability', href: '/sustainability' },
  { label: 'Newsroom', href: '/news' },
  { label: 'Investors', href: '/investors' },
];

export const categories = [
  {
    id: 'carbonated', name: 'Carbonated', line: 'Bright, bubbling classics.',
    shade: 'g-blush', img: '/img/loveapple.webp',
    brands: ['Love Apple', 'Pepyo', 'Malty', 'Jeera King', 'Soda'],
    href: '/brands/carbonated',
  },
  {
    id: 'fruit', name: 'Fruit Drinks', line: 'Real fruit, gently poured.',
    shade: 'g-mango', img: '/img/mozzy.webp',
    brands: ['Mozzy', 'Guava', 'Lychee', 'Limpoo', 'Aseptic packs'],
    href: '/brands/fruit',
  },
  {
    id: 'energy', name: 'Energy Drinks', line: 'A clean lift for long days.',
    shade: 'g-energy', img: null,
    brands: ['Changer', 'Powermode', 'Oxx'],
    href: '/brands/energy',
  },
  {
    id: 'water', name: 'Packaged Water', line: 'Pure, every litre.',
    shade: 'g-water', img: null,
    brands: ['Davat Drinking Water · 1 L'],
    href: '/brands/water',
  },
];

export const heroPacks = [
  {
    id: 'loveapple', name: 'Love Apple', category: 'Carbonated',
    kind: 'Apple juice-based drink', line: ['Crisp apple,', 'gently', 'sparkling.'],
    note: 'A familiar favourite at the family table, poured cold.',
    tags: ['Apple juice-based', 'Tasty & fizzy'], img: '/img/loveapple.webp',
    shade: '#F6DEDA', accent: '#B5222A', href: '/brands/carbonated',
  },
  {
    id: 'mozzy', name: 'Mozzy', category: 'Fruit Drinks',
    kind: 'Mango drink', line: ['Ripe mango,', 'poured', 'slow.'],
    note: 'Summer sweetness from the first sip to the last.',
    tags: ['Mango drink', '150 ml pack'], img: '/img/mozzy.webp',
    shade: '#FBE7C4', accent: '#C9781A', href: '/brands/fruit',
  },
  {
    id: 'changer', name: 'Changer', category: 'Energy Drinks',
    kind: 'Energy drink', line: ['Energy,', 'refined.', ''],
    note: 'A clean, bright lift for long days and late nights.',
    tags: ['Energy drink', 'Slim can'], img: '/img/changer.webp',
    shade: '#D9E9F5', accent: '#1E7FA8', href: '/brands/energy',
  },
];

export const numbers = [
  { value: 1998, label: 'The year our story begins', prefix: 'Since ', plain: true, verify: true },
  { value: 35, suffix: '+', label: 'Drinks across our range', verify: true },
  { value: 4, label: 'Categories, from fizz to fruit' },
  { value: 4, label: 'States we pour across today' },
];

export const news = [
  { tag: 'Film', title: 'Inside Davat: the corporate film', text: 'A look at the people, the plant and the care behind every bottle.', href: '/news' },
  { tag: 'Campaign', title: 'Peelo Davat — it’s Davat time', text: 'Our latest campaign celebrates the small, shared moments.', href: '/news' },
  { tag: 'Company', title: 'Vision 2030 and the values behind it', text: 'Quality, customer satisfaction, respect and unimpeachable trust.', href: '/news' },
];

export const investorLinks = [
  'Financial Results', 'Corporate Announcements', 'Board & Committees',
  'Policies', 'Annual Return', 'Grievance Redressal',
];

export const contact = {
  care: '+91 77000 43000',
  careHref: 'tel:+917700043000',
  email: 'care@davatbeverages.com',
  cs: 'cs@davatbeverages.com',
  hours: 'Monday to Saturday, 9 am – 7 pm',
  corporate: 'Office 1306, 13th Floor, RK Supreme, 150 Feet Ring Road, Mavdi, Rajkot, Gujarat 360005',
  registered: 'Plot No. 1-2, Moviya–Shreenathgadh Road, Moviya, Gondal, Rajkot, Gujarat 360330',
  cin: 'U15549GJ2017PLC099052',
  fssai: '10017021002972',
};
