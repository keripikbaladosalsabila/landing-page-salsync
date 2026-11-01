// The original page displays three identical cards. No new variants are implied.
export const products = [
  { name: 'Kripik Balado Salsabila', price: 25000, image: '/images/1bung.webp' },
  { name: 'Kripik Balado Salsabila', price: 25000, image: '/images/1bung.webp' },
  { name: 'Kripik Balado Salsabila', price: 25000, image: '/images/1bung.webp' },
];

export const formatPrice = (price) => `Rp ${new Intl.NumberFormat('id-ID').format(price)}`;
