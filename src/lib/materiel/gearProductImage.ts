/**
 * Resolves a canonical fallback product image for gear / kit items based on
 * item name and category when no custom imageUrl is provided.
 */
export function resolveGearProductImage(
  name: string,
  category: string,
  imageUrl?: string,
): string {
  if (imageUrl && imageUrl.trim()) return imageUrl.trim();
  const hay = `${name} ${category}`.toLowerCase();
  if (
    hay.includes('tente') ||
    hay.includes('bivouac') ||
    hay.includes('abri') ||
    hay.includes('tarp') ||
    hay.includes('hamac')
  ) {
    return '/assets/images/product-tent.jpg';
  }
  if (hay.includes('duvet') || hay.includes('couchage') || hay.includes('matelas')) {
    return '/assets/images/product-sleeping.jpg';
  }
  if (
    hay.includes('ski') ||
    hay.includes('raquette') ||
    hay.includes('piolet') ||
    hay.includes('alpin')
  ) {
    return '/assets/images/club-ski.jpg';
  }
  if (
    hay.includes('kayak') ||
    hay.includes('pagaie') ||
    hay.includes('naut') ||
    hay.includes('baign') ||
    hay.includes('mer') ||
    hay.includes('plage')
  ) {
    return '/assets/images/adventure-kayak.jpg';
  }
  if (
    hay.includes('photo') ||
    hay.includes('camera') ||
    hay.includes('caméra') ||
    hay.includes('drone') ||
    hay.includes('jumelles')
  ) {
    return '/assets/images/club-photo.jpg';
  }
  if (
    hay.includes('velo') ||
    hay.includes('vélo') ||
    hay.includes('casque') ||
    hay.includes('sacoche') ||
    hay.includes('cycle') ||
    hay.includes('gravel')
  ) {
    return '/assets/images/adventure-hiking.jpg';
  }
  if (
    hay.includes('rechaud') ||
    hay.includes('réchaud') ||
    hay.includes('cuisine') ||
    hay.includes('jetboil') ||
    hay.includes('batterie') ||
    hay.includes('powerbank') ||
    hay.includes('adaptateur') ||
    hay.includes('chargeur') ||
    hay.includes('gps') ||
    hay.includes('boussole') ||
    hay.includes('carte') ||
    hay.includes('montre')
  ) {
    return '/assets/images/product-headlamp.jpg';
  }
  if (
    hay.includes('pharmacie') ||
    hay.includes('secours') ||
    hay.includes('trousse') ||
    hay.includes('couverture de survie') ||
    hay.includes('sifflet') ||
    hay.includes('hygiène') ||
    hay.includes('hygiene') ||
    hay.includes('solaire')
  ) {
    return '/assets/images/product-bottle.jpg';
  }
  if (
    hay.includes('frontale') ||
    hay.includes('eclairage') ||
    hay.includes('éclairage') ||
    hay.includes('lampe')
  ) {
    return '/assets/images/product-headlamp.jpg';
  }
  if (
    hay.includes('crampon') ||
    hay.includes('chaussure') ||
    hay.includes('baton') ||
    hay.includes('bâton')
  ) {
    return '/assets/images/product-backpack-2.jpg';
  }
  if (hay.includes('veste') || hay.includes('doudoune') || hay.includes('textile')) {
    return '/assets/images/product-jacket.jpg';
  }
  if (
    hay.includes('gourde') ||
    hay.includes('hydrat') ||
    hay.includes('filtre') ||
    hay.includes('poche') ||
    hay.includes('thermos') ||
    hay.includes('eau')
  ) {
    return '/assets/images/product-bottle.jpg';
  }
  return '/assets/images/product-backpack.jpg';
}
