import React from 'react';
import ProductImageCarousel from './ProductImageCarousel';

export default function ProductGallery({ product }) {
  return <div className="product-gallery">
    <ProductImageCarousel
      className="product-detail-carousel"
      images={[product.image_url, ...(product.images || [])]}
      alt={product.name}
    />
  </div>;
}
