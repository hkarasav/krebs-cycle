import manifest from '../data/supplement-photos.json';

export type SupplementPhoto = {
  key: string; name: string; brand: string; formula: string;
  sourcePage: string; catalogueSource: string; src: string; imageSourceUrl: string; retrievedOn: string;
};
export const supplementPhotos = manifest.photos as SupplementPhoto[];
export const supplementPhotoVersion = manifest.version;
const byKey = new Map(supplementPhotos.map(photo => [photo.key, photo]));

// A product's photograph is never inferred from a similar name. If its identity
// or formulation is edited, stop showing the old package image.
export function getSupplementPhoto(product: { photoKey?: string; name: string; brand: string; formula: string; source: string }) {
  const photo = product.photoKey ? byKey.get(product.photoKey) : undefined;
  return photo && product.name === photo.name && product.brand === photo.brand
    && product.formula === photo.formula && product.source === photo.catalogueSource ? photo : undefined;
}
