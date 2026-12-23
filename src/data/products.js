// The brands are invented for this game.
// Prices are in Finnish markka, as they were before the euro.
// Every product has a matching 3D model in view/productModels.js, keyed by id.
export const PRODUCTS = [
  { id: 'milk', name: 'Maito', brand: 'Navetan Ylpeys', price: 4.2 },
  { id: 'bread', name: 'Ruisleipä', brand: 'Reikä-Reijo', price: 7.9 },
  { id: 'cheese', name: 'Juusto', brand: 'Koloinen', price: 32.5 },
  { id: 'banana', name: 'Banaani', brand: 'Keltainen Kaari', price: 8.95 },
  { id: 'apple', name: 'Omena', brand: 'Omppula', price: 9.95 },
  { id: 'melon', name: 'Vesimeloni', brand: 'Raitapallo', price: 14.9 },
  { id: 'fish', name: 'Kala', brand: 'Evä & Pojat', price: 39.9 },
  { id: 'carrot', name: 'Porkkana', brand: 'Penkin Pohja', price: 5.5 },
  { id: 'coffee', name: 'Kahvi', brand: 'Silmät Auki', price: 17.95 },
  { id: 'eggs', name: 'Munat', brand: 'Kotkotus', price: 11.5 },
  { id: 'icecream', name: 'Jäätelö', brand: 'Tötterö-Tauno', price: 6.5 },
  { id: 'soda', name: 'Limsa', brand: 'Poreileva Pena', price: 9.9 },
  { id: 'cake', name: 'Kakku', brand: 'Kermakallio', price: 45 },
  { id: 'pizza', name: 'Pizza', brand: 'Lättänä', price: 19.9 },
  { id: 'paper', name: 'Vessapaperi', brand: 'Rulla-Rauha', price: 21.5 },
  { id: 'sausage', name: 'Makkara', brand: 'Nakki-Niilo', price: 16.9 },
  { id: 'soup', name: 'Hernekeitto', brand: 'Torstain Toivo', price: 5.9 },
  { id: 'candy', name: 'Irtokarkit', brand: 'Pussin Pohja', price: 12.9 },
  { id: 'cassette', name: 'C-kasetti', brand: 'Kelaa Itse', price: 13.5 },
  { id: 'video', name: 'Videokasetti', brand: 'Nauha-Nestori', price: 24.9 },
];

export const PRODUCT_BY_ID = Object.fromEntries(PRODUCTS.map((product) => [product.id, product]));

export function formatMarkka(price) {
  return `${price.toFixed(2).replace('.', ',')} mk`;
}
