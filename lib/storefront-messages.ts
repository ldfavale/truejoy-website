// Textos nuevos de la tienda (es-AR), reunidos para la migración a next-intl.
export const storefrontMessages = {
  sortRelevance: "Relevancia",
  viewFullCatalog: "Ver catálogo completo",
  previousPrice: "Precio anterior:",
  currentPrice: "Precio actual:",
  gallery: {
    previous: "Foto anterior",
    next: "Foto siguiente",
    close: "Cerrar",
    openLightbox: "Ampliar foto",
    lightboxTitle: (productName: string) => `Fotos de ${productName}`,
    lightboxHint: "Usá las flechas para cambiar de foto. Pellizcá, usá la rueda o hacé doble clic para hacer zoom.",
    goTo: (position: number) => `Ver foto ${position}`,
    imageUnavailable: "Imagen no disponible",
  },
} as const
