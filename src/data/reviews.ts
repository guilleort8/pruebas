/** Reseñas de la portada. */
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
    text: '', // TODO: pegar el texto real de la reseña de Google
  },
  {
    author: 'Gustavo Fernández Parrilla',
    rating: 5,
    text: '', // TODO: pegar el texto real de la reseña de Google
  },
  {
    author: 'Álvaro Delgado',
    rating: 5,
    text: '', // TODO: pegar el texto real de la reseña de Google
  },
];
