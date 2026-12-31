// The parts of a store. Names are in texts.js, and each store says where they are.
// `landmark` is the product that towers over the department, so that it can be found from afar.
export const DEPARTMENTS = [
  { id: 'fruit', color: 0x3f9a3c, landmark: 'banana' },
  { id: 'bakery', color: 0xd9782b, landmark: 'cake' },
  { id: 'electronics', color: 0x6b4fc0, landmark: 'floppy' },
  { id: 'home', color: 0xc2498f, landmark: 'cactus' },
  { id: 'bathroom', color: 0x1f9e98, landmark: 'duck' },
  { id: 'fish', color: 0xcc3d36, landmark: 'fish' },
  { id: 'pantry', color: 0xa9780f, landmark: 'coffee' },
  { id: 'dairy', color: 0x3583c9, landmark: 'icecream' },
];

export const DEPARTMENT_BY_ID = Object.fromEntries(
  DEPARTMENTS.map((department) => [department.id, department]),
);
