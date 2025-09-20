// Simple test script to verify camera images are loading
const cameras = [
  'Ingreso',
  'Patio',
  'Portones',
  'Quincho'
];

console.log('Testing camera image URLs...\n');

cameras.forEach(camera => {
  const url = `http://10.1.1.252:5000/api/${camera}/latest.jpg`;
  console.log(`Camera: ${camera}`);
  console.log(`URL: ${url}`);
  console.log('---');
});

console.log('\nTo test manually, open these URLs in your browser:');
cameras.forEach(camera => {
  console.log(`http://10.1.1.252:5000/api/${camera}/latest.jpg`);
});