/** Reseñas de la portada. Textos literales, copiados de la web anterior del restaurante (barracu.es): no corregirlos ni resumirlos. */
export type Review = {
  author: string;
  rating: 1 | 2 | 3 | 4 | 5;
  /** Si está vacío se muestran solo el nombre y las estrellas. */
  text: string;
};

export const reviews: Review[] = [
  {
    author: 'Carlos Javier Soto Sitcha',
    rating: 5,
    text: 'Sitio muy agradable, muy buena calidad en todo lo que pedimos cada vez que vamos y el personal impecable, te hacen sentir muy cómodos. Recomiendo también los bocadillos de barra entera y las raciones son generosas.',
  },
  {
    author: 'Gustavo Fernández Parrilla',
    rating: 5,
    text: 'Me ha parecido un buen bar, buena comida, buen trato, buenos camareros. Repetiré. Hemos estado 3. Hemos comido de menú. Platos grandes y comida riquisima. Lo recomiendo.',
  },
  {
    author: 'Álvaro Delgado',
    rating: 5,
    text: 'Fuimos a este restaurante en una comida familiar y la experiencia fue excelente de principio a fin. El personal fue muy amable y atento, nos hicieron sentir como en casa desde que llegamos.',
  },
];
