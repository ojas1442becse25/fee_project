import careers from '../data/careers.json' with { type: 'json' };

export function listCareers() {
  return careers;
}

export function getCareerBySlug(slug) {
  return careers.find((career) => career.slug === slug);
}
