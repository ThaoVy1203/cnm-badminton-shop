import { useMemo, useState } from 'react'
import ProductCard from '../../../components/customer/ProductCard/ProductCard'
import { categoryFilters } from '../../../data/categories'
import {
  brandOptions,
  priceRangeOptions,
  products,
  sortOptions,
} from '../../../data/products'
import './ProductsPage.css'

function ProductsPage({
  activeCategory = 'all',
  onCategoryChange,
  searchQuery = '',
  onClearSearch,
  onAddToCart,
  onViewDetail,
}) {
  const [selectedBrands, setSelectedBrands] = useState([])
  const [priceRange, setPriceRange] = useState('all')
  const [saleOnly, setSaleOnly] = useState(false)
  const [newOnly, setNewOnly] = useState(false)
  const [sortBy, setSortBy] = useState('featured')

  const handleToggleBrand = (brandValue) => {
    setSelectedBrands((prev) =>
      prev.includes(brandValue)
        ? prev.filter((item) => item !== brandValue)
        : [...prev, brandValue],
    )
  }

  const handleResetFilters = () => {
    onCategoryChange?.('all')
    setSelectedBrands([])
    setPriceRange('all')
    setSaleOnly(false)
    setNewOnly(false)
    setSortBy('featured')
    onClearSearch?.()
  }

  const visibleProducts = useMemo(() => {
    const keyword = searchQuery.trim().toLowerCase()

    const filtered = products.filter((product) => {
      const matchesCategory =
        activeCategory === 'all' || product.category === activeCategory
      const matchesBrand =
        selectedBrands.length === 0 || selectedBrands.includes(product.brand)
      const matchesPrice =
        priceRange === 'all' ||
        (priceRange === 'under-1m' && product.price < 1000000) ||
        (priceRange === '1m-3m' &&
          product.price >= 1000000 &&
          product.price <= 3000000) ||
        (priceRange === 'over-3m' && product.price > 3000000)
      const matchesSale = !saleOnly || product.isSale
      const matchesNew = !newOnly || product.isNew
      const matchesSearch =
        !keyword ||
        product.name.toLowerCase().includes(keyword) ||
        product.brand.toLowerCase().includes(keyword)

      return (
        matchesCategory &&
        matchesBrand &&
        matchesPrice &&
        matchesSale &&
        matchesNew &&
        matchesSearch
      )
    })

    return [...filtered].sort((a, b) => {
      if (sortBy === 'price-asc') return a.price - b.price
      if (sortBy === 'price-desc') return b.price - a.price
      if (sortBy === 'rating') return b.rating - a.rating
      return a.id - b.id
    })
  }, [activeCategory, selectedBrands, priceRange, saleOnly, newOnly, sortBy, searchQuery])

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
              {brandOptions.map((brand) => (
                <label key={brand.value} className="prod-option">
                  <input
                    type="checkbox"
                    checked={selectedBrands.includes(brand.value)}
                    onChange={() => handleToggleBrand(brand.value)}
                  />
                  <span>{brand.label}</span>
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
              <label className="prod-option">
                <input
                  type="checkbox"
                  checked={newOnly}
                  onChange={(event) => setNewOnly(event.target.checked)}
                />
                <span>Hàng mới về</span>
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

            {visibleProducts.length > 0 ? (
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
