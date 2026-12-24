/**
 * Datos estructurados (JSON-LD) para Google. Se generan siempre desde
 * src/data/, nunca a mano.
 */
import { business, dayOrder, openingHours, specialDays, type DayKey } from '../data/business';
import { categories, type Category, type Dish } from '../data/menu';
import { canonicalUrl } from './url';

const schemaDays: Record<DayKey, string> = {
  lunes: 'Monday',
  martes: 'Tuesday',
  miercoles: 'Wednesday',
  jueves: 'Thursday',
  viernes: 'Friday',
  sabado: 'Saturday',
  domingo: 'Sunday',
};

export function restaurantSchema(imageUrl: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Restaurant',
    '@id': `${canonicalUrl('/')}#restaurant`,
    name: business.name,
    description: business.description,
    url: canonicalUrl('/'),
    image: imageUrl,
    telephone: business.phoneE164,
    email: business.email,
    address: {
      '@type': 'PostalAddress',
      streetAddress: business.address.street,
      postalCode: business.address.postalCode,
      addressLocality: business.address.locality,
      addressRegion: business.address.region,
      addressCountry: business.address.country,
    },
    hasMap: business.mapsUrl,
    servesCuisine: business.servesCuisine,
    priceRange: business.priceRange,
    acceptsReservations: true,
    openingHoursSpecification: dayOrder.flatMap((day) => {
      const hours = openingHours[day];
      if (!hours) return []; // día cerrado: sin entrada
      return [
        {
          '@type': 'OpeningHoursSpecification',
          dayOfWeek: `https://schema.org/${schemaDays[day]}`,
          opens: hours.open,
          closes: hours.close,
        },
      ];
    }),
    ...(specialDays.length ? { specialOpeningHoursSpecification: specialDays.map((d) => ({
      '@type': 'OpeningHoursSpecification', validFrom: d.date, validThrough: d.date, opens: d.hours?.open ?? '00:00', closes: d.hours?.close ?? '00:00',
    })) } : {}),
    sameAs: Object.values(business.social),
    hasMenu: canonicalUrl('/carta'),
  };
}

function offer(price: number, name?: string) {
  return {
    '@type': 'Offer',
    ...(name ? { name } : {}),
    price: price.toFixed(2),
    priceCurrency: 'EUR',
  };
}

function menuItem(dish: Dish) {
  const offers: ReturnType<typeof offer>[] = [];
  if (typeof dish.price === 'number') offers.push(offer(dish.price));
  if (dish.prices) {
    if (dish.prices.montadito !== null) offers.push(offer(dish.prices.montadito, 'Montadito'));
    if (dish.prices.bocadillo !== null) offers.push(offer(dish.prices.bocadillo, 'Bocadillo'));
  }
  return {
    '@type': 'MenuItem',
    name: dish.name,
    ...(dish.description ? { description: dish.description } : {}),
    ...(offers.length === 1 ? { offers: offers[0] } : offers.length > 1 ? { offers } : {}),
  };
}

function menuSection(category: Category) {
  return {
    '@type': 'MenuSection',
    name: category.name,
    description: category.intro,
    url: canonicalUrl(`/${category.slug}`),
    hasMenuItem: category.dishes.map(menuItem),
  };
}

export function menuSectionSchema(category: Category) {
  return { '@context': 'https://schema.org', ...menuSection(category) };
}

export function menuSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Menu',
    name: `Carta de ${business.name}`,
    url: canonicalUrl('/carta'),
    inLanguage: 'es',
    hasMenuSection: categories.map(menuSection),
  };
}

/** Ayuda a Google a mostrar "Barracu" como nombre del sitio (solo en la portada). */
export const websiteSchema = () => ({ '@context': 'https://schema.org', '@type': 'WebSite', name: business.name, url: canonicalUrl('/') });

export function breadcrumbSchema(items: { name: string; path: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      item: canonicalUrl(item.path),
    })),
  };
}
