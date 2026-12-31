import api, { resolveAssetUrl } from './axios'

export async function getCategoriesApi() {
  const { data } = await api.get('/categories')
  return (data.data || []).map((cat) => ({
    ...cat,
    image_url: resolveAssetUrl(cat.image_url),
  }))
}

export async function getBrandsApi() {
  const { data } = await api.get('/brands')
  return data.data || []
}

export async function getProductsApi(params = {}) {
  const { data } = await api.get('/products', { params })
  return {
    items: data.data || [],
    total: data.meta?.total ?? (data.data?.length || 0),
    meta: data.meta || {},
  }
}

export async function getProductDetailApi(idOrSlug) {
  const { data } = await api.get(`/products/${encodeURIComponent(idOrSlug)}`)
  return data.data
}

export async function getFeaturedReviewsApi(params = {}) {
  const { data } = await api.get('/reviews/featured', { params })
  return data.data || []
}

export async function getProductReviewsApi(idOrSlug) {
  const { data } = await api.get(`/products/${encodeURIComponent(idOrSlug)}/reviews`)
  return {
    items: data.data || [],
    summary: data.summary || { rating_avg: 0, review_count: 0 },
  }
}

export async function createProductReviewApi(idOrSlug, payload) {
  const { data } = await api.post(`/products/${encodeURIComponent(idOrSlug)}/reviews`, payload)
  return data
}

export async function getPublicSettingsApi() {
  const { data } = await api.get('/settings/public')
  return data.data || {}
}

export function mapProductFromApi(apiProduct) {
  if (!apiProduct) return null

  const badge =
    apiProduct.discount_percent && apiProduct.discount_percent > 0
      ? { text: `-${apiProduct.discount_percent}%`, variant: 'discount' }
      : null

  const primaryImage = resolveAssetUrl(apiProduct.primary_image) || '/images/Products/racket.jpeg'

  return {
    id: apiProduct.id,
    slug: apiProduct.slug,
    code: apiProduct.code || apiProduct.slug?.toUpperCase() || `PRD-${apiProduct.id}`,
    name: apiProduct.name,
    shortName: apiProduct.name,
    brand: apiProduct.brand?.name || '',
    brandSlug: apiProduct.brand?.slug || '',
    category: apiProduct.category?.slug || '',
    categoryName: apiProduct.category?.name || '',
    playStyle: apiProduct.play_style ?? null,
    subcategoryName: apiProduct.subcategory?.name || '',
    price: Number(apiProduct.price ?? 0),
    originalPrice: apiProduct.original_price ? Number(apiProduct.original_price) : null,
    discountPercent: apiProduct.discount_percent ?? null,
    rating: Number(apiProduct.rating_avg ?? 0),
    reviewCount: Number(apiProduct.review_count ?? 0),
    soldCount: Number(apiProduct.sold_count ?? 0),
    totalStock: Number(apiProduct.total_stock ?? 0),
    inStock: Boolean(apiProduct.in_stock),
    stockLabel: apiProduct.in_stock ? `Còn hàng (${apiProduct.total_stock})` : 'Hết hàng',
    badge,
    isSale: Boolean(apiProduct.is_sale),
    image: primaryImage,
    alt: apiProduct.primary_image_alt || apiProduct.name,
    description: apiProduct.description || '',
    warrantyMonths: apiProduct.warranty_months ?? null,
    warrantyNote: apiProduct.warranty_note || '',
    optionGroups: apiProduct.option_groups || [],
    defaultVariant: apiProduct.default_variant || null,
    highlightSummary: apiProduct.highlight_summary || '',
    highlights: apiProduct.highlights || [],
    specs: apiProduct.specs || [],
    gallery:
      Array.isArray(apiProduct.images) && apiProduct.images.length > 0
        ? apiProduct.images.map((img) => ({
            src: resolveAssetUrl(img.image_url) || primaryImage,
            alt: img.alt_text || apiProduct.name,
          }))
        : [
            {
              src: primaryImage,
              alt: apiProduct.primary_image_alt || apiProduct.name,
            },
          ],
    variants: apiProduct.variants || [],
    relatedProducts: (apiProduct.related_products || []).map(mapProductFromApi),
  }
}
