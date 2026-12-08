const raytopMap = 'https://www.google.com/maps/d/viewer?mid=1bZO7EZYNBHkEo6wHNMxbZDmD9nXz3as';

export const mapProjects = [
  {
    id: 'carlo',
    title: 'Carlo Medici Aesthetica',
    position: [55.7546492, 37.5466575],
    address: 'Москва, Мантулинская улица, 9, корп. 4',
    image: '/assets/map-carlo.webp',
    demo: false,
    source: raytopMap,
  },
  {
    id: 'here',
    title: 'Here’n’Now',
    position: [55.7537772, 37.6621706],
    address: 'Москва, 2-й Сыромятнический переулок, 1',
    image: '/assets/map-here.webp',
    demo: false,
    source: raytopMap,
  },
  {
    id: 'kiosk',
    title: 'Kiosk 1936',
    position: [55.7615749, 37.6428381],
    address: 'Москва, Чистопрудный бульвар, 12, корп. 4',
    image: '/assets/map-kiosk.webp',
    demo: false,
    source: raytopMap,
  },
];

export const mapTileProvider = {
  url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
  attribution: '© OpenStreetMap contributors',
  attributionUrl: 'https://www.openstreetmap.org/copyright',
};
