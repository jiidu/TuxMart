// Prices are in Finnish markka, as they were before the euro.
// Every product has a matching 3D model in view/productModels.js, keyed by id.
export const PRODUCTS = [
  { id: 'milk', price: 4.2 },
  { id: 'bread', price: 7.9 },
  { id: 'cheese', price: 32.5 },
  { id: 'banana', price: 8.95 },
  { id: 'apple', price: 9.95 },
  { id: 'melon', price: 14.9 },
  { id: 'fish', price: 39.9 },
  { id: 'carrot', price: 5.5 },
  { id: 'coffee', price: 17.95 },
  { id: 'eggs', price: 11.5 },
  { id: 'icecream', price: 6.5 },
  { id: 'soda', price: 9.9 },
  { id: 'cake', price: 45 },
  { id: 'pizza', price: 19.9 },
  { id: 'paper', price: 21.5 },
  { id: 'sausage', price: 16.9 },
  { id: 'soup', price: 5.9 },
  { id: 'candy', price: 12.9 },
  { id: 'cassette', price: 13.5 },
  { id: 'video', price: 24.9 },
];

export const PRODUCT_BY_ID = Object.fromEntries(PRODUCTS.map((product) => [product.id, product]));
