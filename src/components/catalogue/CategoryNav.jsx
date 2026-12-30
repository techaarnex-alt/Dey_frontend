import React from 'react';
import { LuSlidersHorizontal } from 'react-icons/lu';
import TestCategoryIcon from '../common/TestCategoryIcon';

export default function CategoryNav({
  categories = [],
  selectedCategory = 'All',
  onSelectCategory,
  onOpenCategoryReorder,
  totals = {},
}) {
  const categoryMap = new Map(categories.map((category) => [category.name, category]));
  const categoryNames = ['All', ...[...categoryMap.keys()].filter((name) => name !== 'All')];

  return (
    <div className="catalogue-category-nav-wrapper">
      <div className="catalogue-category-bar" role="tablist" aria-label="Test categories navigation">
        <div className="catalogue-category-scroll">
          {categoryNames.map((catName) => {
            const isActive = selectedCategory === catName;
            const catData = categoryMap.get(catName);

            // Dynamic counts distinguishing catalogue tests vs parameters
            const testCount = catName === 'All'
              ? (totals.catalogueTests || 0)
              : (catData?.catalogueTestCount || 0);

            const paramCount = catName === 'All'
              ? (totals.nestedParameters || 0)
              : (catData?.nestedParameterCount || 0);

            const title = catName === 'All'
              ? `All categories: ${testCount} catalogue tests, ${paramCount} nested parameters`
              : `${catName}: ${testCount} tests (${paramCount} parameters)`;

            return (
                <button
                  key={catName}
                  type="button"
                  className={`category-nav-tab ${isActive ? 'active' : ''}`}
                  onClick={() => onSelectCategory(catName)}
                  role="tab"
                  aria-selected={isActive}
                  title={title}
                >
                  <TestCategoryIcon category={catName} className="category-nav-icon" />
                  <span className="category-nav-label">{catName}</span>
                  <span className={`category-nav-badge ${isActive ? 'active' : ''}`}>
                    {testCount}
                  </span>
                  {paramCount > 0 && (
                    <span className="category-nav-subbadge" title={`${paramCount} nested parameters`}>
                      {paramCount}<span className="category-nav-param-label">{paramCount === 1 ? ' param' : ' params'}</span><span className="category-nav-param-short" aria-hidden="true">p</span>
                    </span>
                  )}
                </button>
            );
          })}
        </div>

        {onOpenCategoryReorder && (
          <button
            type="button"
            className="category-reorder-btn secondary small"
            onClick={onOpenCategoryReorder}
            title="Reorder category display order"
          >
            <LuSlidersHorizontal /> Reorder
          </button>
        )}
      </div>
    </div>
  );
}
