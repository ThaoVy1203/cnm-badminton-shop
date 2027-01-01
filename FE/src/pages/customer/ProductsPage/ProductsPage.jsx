import { useEffect, useMemo, useState } from 'react'
import {
  getBrandsApi,
  getCategoriesApi,
  getProductsApi,
  mapProductFromApi,
} from '../../../api/catalogApi'
import ProductCard from '../../../components/customer/ProductCard/ProductCard'
import { priceRangeOptions, sortOptions } from '../../../data/products'
import './ProductsPage.css'

const SORT_MAP = {
  featured: 'featured',
  'price-asc': 'price_asc',
  'price-desc': 'price_desc',
  rating: 'rating',
}

function ProductsPage({
  activeCategory = 'all',
  onCategoryChange,
  searchQuery = '',
  onClearSearch,
  onAddToCart,
  onViewDetail,
}) {
  const [categories, setCategories] = useState([])
  const [brands, setBrands] = useState([])
  const [selectedBrands, setSelectedBrands] = useState([])
  const [priceRange, setPriceRange] = useState('all')
  const [saleOnly, setSaleOnly] = useState(false)
  const [sortBy, setSortBy] = useState('featured')
  const [productsState, setProductsState] = useState({
    key: '',
    items: [],
    error: '',
  })

  useEffect(() => {
    let isMounted = true
    Promise.all([getCategoriesApi(), getBrandsApi()])
      .then(([catList, brandList]) => {
        if (!isMounted) return
        setCategories(catList)
        setBrands(brandList)
      })
      .catch(() => {
        if (!isMounted) return
        setCategories([])
        setBrands([])
      })

    return () => {
      isMounted = false
    }
  }, [])

  const categoryFilters = useMemo(
    () => [
      { id: 'all', label: 'Tất cả' },
      ...categories.map((cat) => ({ id: cat.slug, label: cat.name })),
    ],
    [categories],
  )

  const trimmedSearch = searchQuery.trim()
  const brandKey = selectedBrands.join(',')
  const requestKey = `${activeCategory}::${brandKey}::${priceRange}::${saleOnly}::${sortBy}::${trimmedSearch}`
  const isLoading = productsState.key !== requestKey

  useEffect(() => {
    let isMounted = true
    const params = {
      sort: SORT_MAP[sortBy] || 'featured',
    }
    if (activeCategory && activeCategory !== 'all') {
      params.category = activeCategory
    }
    if (brandKey) {
      params.brand = brandKey
    }
    if (priceRange === 'under-1m') {
      params.max_price = 999999
    } else if (priceRange === '1m-3m') {
      params.min_price = 1000000
      params.max_price = 3000000
    } else if (priceRange === 'over-3m') {
      params.min_price = 3000001
    }
    if (saleOnly) {
      params.sale_only = 1
    }
    if (trimmedSearch) {
      params.search = trimmedSearch
    }

    getProductsApi(params)
      .then(async ({ items, meta }) => {
        for (let page = 2; isMounted && page <= meta.last_page; page++) {
          const next = await getProductsApi({ ...params, page })
          items.push(...next.items)
        }
        if (!isMounted) return
        setProductsState({
          key: requestKey,
          items: items.map(mapProductFromApi),
          error: '',
        })
      })
      .catch(() => {
        if (!isMounted) return
        setProductsState({
          key: requestKey,
          items: [],
          error: 'Không thể tải danh sách sản phẩm. Vui lòng thử lại.',
        })
      })

    return () => {
      isMounted = false
    }
  }, [activeCategory, brandKey, priceRange, saleOnly, sortBy, trimmedSearch, requestKey])

  const handleToggleBrand = (brandSlug) => {
    setSelectedBrands((prev) =>
      prev.includes(brandSlug)
        ? prev.filter((item) => item !== brandSlug)
        : [...prev, brandSlug],
    )
  }

  const handleResetFilters = () => {
    onCategoryChange?.('all')
    setSelectedBrands([])
    setPriceRange('all')
    setSaleOnly(false)
    setSortBy('featured')
    onClearSearch?.()
  }

  const visibleProducts = productsState.items

  return (
    <>
      {/* Page Header & Quick Category Filter */}
      <section className="prod-header">
        <div className="container prod-header__inner">
          <h1 className="prod-header__title">Sản phẩm</h1>

          <div
            className="prod-cat-list"
            role="tablist"
            aria-label="Lọc theo danh mục sản phẩm"
          >
            {categoryFilters.map((filter) => {
              const isSelected = activeCategory === filter.id
              return (
                <button
                  key={filter.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  className={`prod-cat-btn ${isSelected ? 'prod-cat-btn--active' : ''}`}
                  onClick={() => onCategoryChange?.(filter.id)}
                >
                  {filter.label}
                </button>
              )
            })}
          </div>
        </div>
      </section>

      {/* Main Catalog Layout: Sidebar Filters + Product Grid */}
      <section className="prod-section">
        <div className="container prod-layout">
          {/* Left Filter Sidebar */}
          <aside className="prod-sidebar" aria-label="Bộ lọc sản phẩm">
            <div className="prod-sidebar__head">
              <h2 className="prod-sidebar__title">Bộ lọc</h2>
              <button
                type="button"
                className="prod-sidebar__reset"
                onClick={handleResetFilters}
              >
                Đặt lại
              </button>
            </div>

            {/* Brand Filter */}
            <fieldset className="prod-fieldset">
              <legend className="prod-fieldset__legend">Thương hiệu</legend>
              {brands.map((brand) => (
                <label key={brand.id} className="prod-option">
                  <input
                    type="checkbox"
                    checked={selectedBrands.includes(brand.slug)}
                    onChange={() => handleToggleBrand(brand.slug)}
                  />
                  <span>{brand.name}</span>
                </label>
              ))}
            </fieldset>

            {/* Price Filter */}
            <fieldset className="prod-fieldset prod-fieldset--divided">
              <legend className="prod-fieldset__legend">Mức giá</legend>
              {priceRangeOptions.map((option) => (
                <label key={option.value} className="prod-option">
                  <input
                    type="radio"
                    name="price-range"
                    value={option.value}
                    checked={priceRange === option.value}
                    onChange={() => setPriceRange(option.value)}
                  />
                  <span>{option.label}</span>
                </label>
              ))}
            </fieldset>

            {/* Tag Filter */}
            <fieldset className="prod-fieldset prod-fieldset--divided">
              <legend className="prod-fieldset__legend">Ưu đãi</legend>
              <label className="prod-option">
                <input
                  type="checkbox"
                  checked={saleOnly}
                  onChange={(event) => setSaleOnly(event.target.checked)}
                />
                <span>Đang giảm giá</span>
              </label>
            </fieldset>
          </aside>

          {/* Right Product Grid */}
          <div className="prod-main">
            <div className="prod-toolbar">
              <p className="prod-toolbar__count">
                Hiển thị{' '}
                <strong className="tabular-nums">{visibleProducts.length}</strong> sản phẩm
              </p>

              <div className="prod-sort">
                <label htmlFor="sort-select" className="prod-sort__label">
                  Sắp xếp:
                </label>
                <select
                  id="sort-select"
                  value={sortBy}
                  onChange={(event) => setSortBy(event.target.value)}
                  className="prod-sort__select"
                >
                  {sortOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {isLoading ? (
              <div className="prod-empty">
                <p className="prod-empty__desc">Đang tải danh sách sản phẩm...</p>
              </div>
            ) : productsState.error ? (
              <div className="prod-empty">
                <p className="prod-empty__desc">{productsState.error}</p>
              </div>
            ) : visibleProducts.length > 0 ? (
              <div className="prod-grid">
                {visibleProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    onAddToCart={onAddToCart}
                    onViewDetail={onViewDetail}
                  />
                ))}
              </div>
            ) : (
              <div className="prod-empty">
                <span className="material-symbols-outlined prod-empty__icon" aria-hidden="true">
                  search_off
                </span>
                <h3 className="prod-empty__title">Không có sản phẩm phù hợp</h3>
                <p className="prod-empty__desc">
                  Thử bỏ bớt điều kiện lọc hoặc tìm kiếm với từ khóa khác.
                </p>
                <button
                  type="button"
                  className="prod-empty__btn"
                  onClick={handleResetFilters}
                >
                  Xem tất cả sản phẩm
                </button>
              </div>
            )}
          </div>
        </div>
      </section>
    </>
  )
}

export default ProductsPage
