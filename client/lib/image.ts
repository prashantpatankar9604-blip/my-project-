export function slugifyName(name: string) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function getPlantImageUrl(name: string | undefined, images: string[] | undefined) {
  if (images && images.length && images[0]) return images[0];
  if (!name) return '/placeholder.svg';
  const slug = slugifyName(name);
  // public/plant-images/plant-[slug].jpg is the naming convention
  return `/plant-images/plant-${slug}.jpg`;
}
