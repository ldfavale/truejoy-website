# catalog-card-carousel

## Objective
En el catálogo (`/productos`), cada tarjeta muestra todas las fotos del producto en un carrusel, sin entrar al detalle.

## Problem
`queryProducts` hace `select("*")` sin `product_media`; la tarjeta solo ve `image_url`.

## Scope
- `lib/products-query.ts`: `queryProducts` trae `media:product_media(*)` ordenado por `position`. Conserva la búsqueda sin acentos (no se escribe otra ruta de consulta).
- `lib/types.ts`: `Product` queda igual; `CatalogProduct = Product & { media?: ProductMedia[] }` (o equivalente).
- `components/catalog-card-carousel.tsx` (nuevo): carrusel con `components/ui/carousel.tsx` + `ProductImage`; flechas y puntos; si hay 1 foto, imagen simple.
- `components/catalog-page-client.tsx`: usa el carrusel en lugar del `Image`.
- `messages/es-UY.json`: claves nuevas bajo `storefront.catalog` (tuteo, sin voseo).

## Constraints
- Clic en flechas/puntos/swipe NO navega al detalle (`stopPropagation`); clic en la foto sí navega.
- Cada string visible o `aria-label` por next-intl; nada hardcodeado.
- Sin dependencias nuevas. Sin SQL. Comentarios en español, identificadores en inglés.
- Sin `media` o vacío: fallback a `image_url`, luego `/images/placeholder.jpg`.
- Solo `loading` normal de next/image en la primera foto; el resto lazy.

## Tasks
- [x] T1 Query + tipos: traer `media` ordenado en `queryProducts`.
- [x] T2 Regla pura `catalogPhotos(product)` en `lib/product-rules.ts` + test en `tests/product-rules.test.ts`.
- [x] T3 Componente `CatalogCardCarousel` + mensajes.
- [x] T4 Integrar en `catalog-page-client.tsx`.

## Checks
typecheck, `npm test`, eslint de archivos tocados, build, revisión manual en `npm run dev`.
TDD: no configurado (checks funcionales ordinarios). Runner: `node --test` (tests/).

## Route
Delegated direct: un writer (4+ archivos no triviales).

## Progress
- T1+T2 commit 358ac05: `queryProducts` embebe `media:product_media(*)` ordenado por `position` (null -> []); `CatalogProduct` en `lib/types.ts`; `catalogPhotos` + 2 tests. Observado: `npm run typecheck` ok, `npm test` 138/138 pass, eslint de archivos tocados ok.
- T3+T4 (commit siguiente): `components/catalog-card-carousel.tsx` (embla, flechas visibles en hover/foco en md+, puntos, 1 foto = imagen simple, controles con stopPropagation), claves `storefront.catalog.{photoAlt,previousPhoto,nextPhoto,goToPhoto}`, integrado en `catalog-page-client.tsx` (se descarta `group-hover:scale-105`). Observado: typecheck, `npm test`, eslint de los 2 archivos y `npm run build` (env placeholder de CI) ok.
- Cartas: `npm ci` se corrió porque faltaba node_modules (sin cambios de dependencias).
- Pendiente: revisión manual en `npm run dev` (no hay BD de desarrollo en este entorno).
