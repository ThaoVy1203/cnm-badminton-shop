import { useEffect, useMemo, useState } from 'react'
import {
  getBrandsApi,
  getCategoriesApi,
  getProductsApi,
  mapProductFromApi,
} from '../../../api/catalogApi'
import ProductCard from '../../../components/customer/ProductCard/ProductCard'
import { playStyles, priceRangeOptions, sortOptions } from '../../../data/products'
import './ProductsPage.css'

const SORT_MAP = {
  featured: 'featured',
  'price-asc': 'price_asc',
  'price-desc': 'price_desc',
  rating: 'rating',
}

function ProductsPage({
  activeCategory = 'all',
  filters = {},
  onFiltersChange,
  onAddToCart,
  onViewDetail,
}) {
  const [categories, setCategories] = useState([])
  const [brands, setBrands] = useState([])
  const brandKey = filters.brand || ''
  const selectedBrands = brandKey.split(',').filter(Boolean)
  const priceRange = filters.price || 'all'
  const playStyle = filters.play_style || ''
  const subcategory = filters.subcategory || ''
  const saleOnly = filters.sale_only === '1'
  const sortBy = filters.sort || 'featured'
  const page = Number(filters.page) || 1
  const trimmedSearch = filters.search?.trim() || ''
  const activeGroup = categories.find((group) => group.slug === activeCategory)
  const showStyles = activeCategory === 'all' || activeGroup?.subcategories.some((sub) => sub.play_style)
  const [filtersError, setFiltersError] = useState(false)
  const [productsState, setProductsState] = useState({
    key: '',
    items: [],
    meta: {},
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
        setFiltersError(true)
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

  const requestKey = JSON.stringify([activeCategory, subcategory, brandKey, playStyle,
    priceRange, saleOnly, sortBy, trimmedSearch, page])
  const isLoading = productsState.key !== requestKey

  useEffect(() => {
    let isMounted = true
    const params = {
      page,
      sort: SORT_MAP[sortBy] || 'featured',
    }
    if (activeCategory && activeCategory !== 'all') {
      params.category = activeCategory
    }
    if (subcategory) params.subcategory = subcategory
    if (playStyle) params.play_style = playStyle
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

    const timer = window.setTimeout(async () => {
      try {
        const { items, meta } = await getProductsApi(params)
        if (!isMounted) return
        setProductsState({ key: requestKey, items: items.map(mapProductFromApi), meta, error: '' })
      } catch (error) {
        if (!isMounted) return
        setProductsState({
          key: requestKey,
          items: [],
          meta: {},
          error: error.response?.status === 422
            ? 'Bộ lọc không hợp lệ. Vui lòng đặt lại bộ lọc.'
            : 'Không thể tải danh sách sản phẩm. Vui lòng thử lại.',
        })
      }
    }, trimmedSearch ? 250 : 0)

    return () => {
      isMounted = false
      window.clearTimeout(timer)
    }
  }, [activeCategory, subcategory, brandKey, playStyle, priceRange, saleOnly, sortBy, trimmedSearch, page, requestKey])

  function changeFilters(changes, category = activeCategory) {
    onFiltersChange({ ...filters, page: undefined, ...changes }, category)
  }

  const handleToggleBrand = (brandSlug) => {
    const next = selectedBrands.includes(brandSlug)
      ? selectedBrands.filter((item) => item !== brandSlug)
      : [...selectedBrands, brandSlug]
    changeFilters({ brand: next.join(',') })
  }

  const handleResetFilters = () => onFiltersChange({}, 'all')
  const { current_page: currentPage, last_page: lastPage, total } = productsState.meta
  const goToPage = (number) => {
    changeFilters({ page: number > 1 ? String(number) : undefined })
    document.querySelector('.prod-main')?.scrollIntoView({ block: 'start' })
  }

  const visibleProducts = productsState.items

  return (
    <>
      {/* Page Header & Quick Category Filter */}
      <section className="prod-header">
        <div className="container prod-header__inner">
          <h1 className="prod-header__title">Sản phẩm</h1>
          <input type="search" className="prod-mobile-search" maxLength={255}
            aria-label="Tìm kiếm sản phẩm" placeholder="Tìm theo tên, hãng hoặc mã SKU"
            value={filters.search || ''} onChange={(event) => changeFilters({ search: event.target.value })} />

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
                  onClick={() => changeFilters({ subcategory: '', play_style: '' }, filter.id)}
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

            {filtersError && <p role="alert">Không thể tải bộ lọc. Hãy tải lại trang.</p>}
            {activeGroup?.subcategories.length > 0 && (
              <label className="prod-subcategory">
                <span className="prod-fieldset__legend">Danh mục con</span>
                <select className="prod-sort__select" value={subcategory}
                  onChange={(event) => changeFilters({ subcategory: event.target.value, play_style: '' })}>
                  <option value="">Tất cả danh mục con</option>
                  {activeGroup.subcategories.map((sub) => (
                    <option key={sub.id} value={sub.slug}>{sub.name}</option>
                  ))}
                </select>
              </label>
            )}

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
                    onChange={() => changeFilters({ price: option.value === 'all' ? '' : option.value })}
                  />
                  <span>{option.label}</span>
                </label>
              ))}
            </fieldset>

            {(showStyles || playStyle) && (
              <fieldset className="prod-fieldset prod-fieldset--divided">
                <legend className="prod-fieldset__legend">Lối chơi</legend>
                {Object.entries({ '': 'Tất cả lối chơi', ...playStyles }).map(([value, label]) => (
                  <label key={value} className="prod-option">
                    <input type="radio" name="play-style" value={value} checked={playStyle === value}
                      onChange={() => changeFilters({ play_style: value, subcategory: '' })} />
                    <span>{label}</span>
                  </label>
                ))}
              </fieldset>
            )}

            {/* Tag Filter */}
            <fieldset className="prod-fieldset prod-fieldset--divided">
              <legend className="prod-fieldset__legend">Ưu đãi</legend>
              <label className="prod-option">
                <input
                  type="checkbox"
                  checked={saleOnly}
                  onChange={(event) => changeFilters({ sale_only: event.target.checked ? '1' : '' })}
                />
                <span>Đang giảm giá</span>
              </label>
            </fieldset>
          </aside>

          {/* Right Product Grid */}
          <div className="prod-main">
            <div className="prod-toolbar">
              <p className="prod-toolbar__count" role="status">
                {isLoading ? 'Đang tìm sản phẩm…' : (
                  <><strong className="tabular-nums">{total ?? 0}</strong> sản phẩm</>
                )}
                {trimmedSearch && <> cho “{trimmedSearch}”</>}
              </p>

              <div className="prod-sort">
                <label htmlFor="sort-select" className="prod-sort__label">
                  Sắp xếp:
                </label>
                <select
                  id="sort-select"
                  value={sortBy}
                  onChange={(event) => changeFilters({ sort: event.target.value })}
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
            {!isLoading && lastPage > 1 && (
              <nav className="prod-pages" aria-label="Phân trang sản phẩm">
                <button className="prod-cat-btn" type="button" disabled={currentPage <= 1}
                  onClick={() => goToPage(currentPage - 1)}>Trang trước</button>
                <span>Trang {currentPage} / {lastPage}</span>
                <button className="prod-cat-btn" type="button" disabled={currentPage >= lastPage}
                  onClick={() => goToPage(currentPage + 1)}>Trang sau</button>
              </nav>
            )}
          </div>
        </div>
      </section>
    </>
  )
}

export default ProductsPage
