import { useMemo, useState } from 'react'
import { categoryFilters, categoryGroups } from '../../../data/categories'
import './CategoriesPage.css'

function CategoriesPage({
  searchQuery = '',
  onClearSearch,
  onNavigate,
  onOpenChat,
}) {
  const [activeFilter, setActiveFilter] = useState('all')

  const filteredCategories = useMemo(() => {
    const keyword = searchQuery.trim().toLowerCase()

    return categoryGroups.filter((group) => {
      const matchesFilter = activeFilter === 'all' || group.id === activeFilter
      const matchesSearch =
        !keyword ||
        group.searchTerms.toLowerCase().includes(keyword) ||
        group.name.toLowerCase().includes(keyword) ||
        group.description.toLowerCase().includes(keyword)

      return matchesFilter && matchesSearch
    })
  }, [activeFilter, searchQuery])

  const handleResetFilters = () => {
    setActiveFilter('all')
    onClearSearch?.()
  }

  return (
    <>
      {/* Page Header & Quick Filter */}
      <section className="cat-header">
        <div className="container cat-header__inner">
          <h1 className="cat-header__title">Danh mục sản phẩm</h1>

          <div
            className="cat-filter-list"
            role="tablist"
            aria-label="Lọc nhanh danh mục chính"
          >
            {categoryFilters.map((filter) => {
              const isSelected = activeFilter === filter.id
              return (
                <button
                  key={filter.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  className={`cat-filter-btn ${isSelected ? 'cat-filter-btn--active' : ''}`}
                  onClick={() => setActiveFilter(filter.id)}
                >
                  {filter.label}
                </button>
              )
            })}
          </div>
        </div>
      </section>

      {/* Categories Grid */}
      <section className="cat-section">
        <div className="container">
          {filteredCategories.length > 0 ? (
            <div className="cat-grid">
              {filteredCategories.map((group) => (
                <article key={group.id} className="cat-group-card">
                  <div>
                    <div className="cat-group-card__top">
                      <h2 className="cat-group-card__title">{group.name}</h2>
                      <span className="cat-group-card__count tabular-nums">
                        {group.subcategories.length} nhóm
                      </span>
                    </div>
                    <p className="cat-group-card__desc">{group.description}</p>

                    <div className="cat-group-card__tags">
                      {group.subcategories.map((sub) => (
                        <a
                          key={sub}
                          href={`#/products?category=${group.id}`}
                          onClick={(event) => {
                            event.preventDefault()
                            onNavigate?.('products', null, group.id)
                          }}
                          className="cat-group-card__tag"
                        >
                          {sub}
                        </a>
                      ))}
                    </div>
                  </div>

                  <div className="cat-group-card__footer">
                    <a
                      href={`#/products?category=${group.id}`}
                      onClick={(event) => {
                        event.preventDefault()
                        onNavigate?.('products', null, group.id)
                      }}
                      className="cat-group-card__cta"
                    >
                      Xem sản phẩm
                    </a>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="cat-empty">
              <span className="material-symbols-outlined cat-empty__icon" aria-hidden="true">
                search_off
              </span>
              <h3 className="cat-empty__title">Không tìm thấy danh mục phù hợp</h3>
              <p className="cat-empty__desc">
                Thử tìm với từ khóa khác hoặc xem lại toàn bộ 5 danh mục chính của Goodminton.
              </p>
              <button
                type="button"
                className="cat-empty__btn"
                onClick={handleResetFilters}
              >
                Xem tất cả danh mục
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Consultation Banner */}
      <section className="cat-consult-section">
        <div className="container">
          <div className="cat-consult">
            <div className="cat-consult__content">
              <h2 className="cat-consult__title">
                Chưa biết chọn dòng vợt hay phụ kiện nào phù hợp?
              </h2>
              <p className="cat-consult__desc">
                Trợ lý AI của Goodminton sẵn sàng gợi ý thông số vợt, mức căng cước và size giày
                chuẩn theo trình độ của bạn.
              </p>
            </div>
            <div className="cat-consult__actions">
              <button
                type="button"
                className="cat-consult__btn cat-consult__btn--primary"
                onClick={() => onOpenChat?.()}
              >
                <span className="material-symbols-outlined" aria-hidden="true">
                  smart_toy
                </span>
                <span>Mở Tư vấn AI</span>
              </button>
              <a
                href="#/products"
                onClick={(event) => {
                  event.preventDefault()
                  onNavigate?.('products', null, 'all')
                }}
                className="cat-consult__btn cat-consult__btn--secondary"
              >
                Vào trang Sản phẩm
              </a>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}

export default CategoriesPage
