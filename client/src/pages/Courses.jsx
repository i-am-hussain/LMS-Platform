import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Check, ChevronDown, Search, SlidersHorizontal, X } from "lucide-react";
import { api } from "../api/client.js";
import { useConfig } from "../context/ConfigContext.jsx";
import CourseCard from "../components/CourseCard.jsx";
import { CardSkeletons } from "../components/Spinner.jsx";
import { pluralize } from "../utils/format.js";

const DEFAULTS = {
  search: "",
  category: "All",
  level: "All",
  price: "all",
  sort: "newest",
  page: 1,
};
const PAGE_SIZE = 9;

function filtersFromParams(params) {
  return {
    search: params.get("search") || "",
    category: params.get("category") || "All",
    level: params.get("level") || "All",
    price: params.get("price") || "all",
    sort: params.get("sort") || "newest",
    page: Math.max(1, parseInt(params.get("page") || "1", 10) || 1),
  };
}

function paramsFromFilters(filters) {
  const params = new URLSearchParams();
  if (filters.search.trim()) params.set("search", filters.search.trim());
  if (filters.category !== DEFAULTS.category)
    params.set("category", filters.category);
  if (filters.level !== DEFAULTS.level) params.set("level", filters.level);
  if (filters.price !== DEFAULTS.price) params.set("price", filters.price);
  if (filters.sort !== DEFAULTS.sort) params.set("sort", filters.sort);
  if (filters.page > 1) params.set("page", String(filters.page));
  return params;
}

export default function Courses() {
  const { config } = useConfig();
  const [searchParams, setSearchParams] = useSearchParams();
  const [filters, setFilters] = useState(() => filtersFromParams(searchParams));
  const [courses, setCourses] = useState([]);
  const [meta, setMeta] = useState({ total: 0, pages: 0, page: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const filtersKey = JSON.stringify(filters);
  const categories = config.categories || [];
  const levels = config.levels || [];

  // Keep state in sync when the URL changes from outside (back/forward, footer links).
  useEffect(() => {
    const next = filtersFromParams(searchParams);
    setFilters((current) =>
      JSON.stringify(current) === JSON.stringify(next) ? current : next,
    );
  }, [searchParams]);

  // Reflect filter changes in the address bar after a short pause.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const next = paramsFromFilters(filters);
      if (next.toString() !== searchParams.toString()) {
        setSearchParams(next, { replace: true, preventScrollReset: true });
      }
    }, 300);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtersKey]);

  // Fetch courses whenever filters change.
  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError("");
      const query = new URLSearchParams();
      if (filters.search.trim()) query.set("search", filters.search.trim());
      if (filters.category !== "All") query.set("category", filters.category);
      if (filters.level !== "All") query.set("level", filters.level);
      if (filters.price !== "all") query.set("price", filters.price);
      query.set("sort", filters.sort);
      query.set("page", String(filters.page));
      query.set("limit", String(PAGE_SIZE));

      try {
        const data = await api(`/courses?${query.toString()}`, {
          signal: controller.signal,
        });
        setCourses(data.courses || []);
        setMeta({
          total: data.total || 0,
          pages: data.pages || 0,
          page: data.page || 1,
        });
      } catch (err) {
        if (err.name === "AbortError") return;
        setError(err.message || "Could not load courses.");
        setCourses([]);
        setMeta({ total: 0, pages: 0, page: 1 });
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 180);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtersKey, reloadKey]);

  const update = (patch, { resetPage = true } = {}) => {
    setFilters((current) => ({
      ...current,
      ...patch,
      ...(resetPage && !Object.prototype.hasOwnProperty.call(patch, "page")
        ? { page: 1 }
        : {}),
    }));
  };

  const goToPage = (page) => {
    setFilters((current) => ({ ...current, page }));
    window.setTimeout(() => {
      document
        .getElementById("catalog-results")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 50);
  };

  const clearFilters = () => {
    setFilters({ ...DEFAULTS });
  };

  const hasActiveFilters =
    filters.search.trim() !== "" ||
    filters.category !== "All" ||
    filters.level !== "All" ||
    filters.price !== "all" ||
    filters.sort !== "newest";

  const pageNumbers = [];
  const firstPage = Math.max(1, Math.min(filters.page - 2, meta.pages - 4));
  const lastPage = Math.min(meta.pages, firstPage + 4);
  for (let page = firstPage; page <= lastPage; page += 1)
    pageNumbers.push(page);

  const priceOptions = [
    { value: "all", label: "All prices" },
    { value: "free", label: "Free" },
    { value: "paid", label: "Paid" },
  ];

  const activeFilterCount =
    (filters.category !== "All" ? 1 : 0) +
    (filters.level !== "All" ? 1 : 0) +
    (filters.price !== "all" ? 1 : 0);

  return (
    <div className="catalog-page">
      <section className="cat-head">
        <div className="container">
          <span className="eyebrow">Course catalog</span>
          <h1>Explore courses</h1>
          <p>Find a course by topic, level or price. Every course includes free preview lessons.</p>
          <div className="cat-search">
            <Search size={20} aria-hidden="true" />
            <input
              type="search"
              value={filters.search}
              onChange={(event) => update({ search: event.target.value })}
              placeholder="Search by course, topic or educator"
              aria-label="Search courses"
            />
            {filters.search && (
              <button
                type="button"
                className="cat-search__clear"
                onClick={() => update({ search: "" })}
                aria-label="Clear search"
              >
                <X size={17} aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </section>

      <div className="container mb-3 min-[901px]:hidden">
        <button
          type="button"
          onClick={() => setFiltersOpen((open) => !open)}
          aria-expanded={filtersOpen}
          aria-controls="catalog-filters"
          className="flex w-full items-center justify-between gap-2 rounded-[11px] border border-line bg-surface px-4 py-3 text-[0.86rem] font-semibold text-ink shadow-[var(--shadow-sm)] transition-colors hover:border-line-strong"
        >
          <span className="inline-flex items-center gap-2">
            <SlidersHorizontal size={16} aria-hidden="true" />
            Filters
            {activeFilterCount > 0 && (
              <span className="grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1.5 text-[0.68rem] font-bold text-white">
                {activeFilterCount}
              </span>
            )}
          </span>
          <ChevronDown
            size={17}
            aria-hidden="true"
            className={`text-muted transition-transform ${filtersOpen ? "rotate-180" : ""}`}
          />
        </button>
      </div>

      <section className="container cat-layout">
        <aside
          id="catalog-filters"
          className={`cat-filters ${filtersOpen ? "" : "max-[900px]:hidden"}`}
          aria-label="Course filters"
        >
          <div className="cat-filters__head">
            <span>
              <SlidersHorizontal size={16} aria-hidden="true" /> Filters
            </span>
            {hasActiveFilters && (
              <button type="button" className="link-btn" onClick={clearFilters}>
                Clear all
              </button>
            )}
          </div>

          <div className="cat-group">
            <h4>Category</h4>
            {["All", ...categories].map((category) => {
              const active = filters.category === category;
              return (
                <button
                  key={category}
                  type="button"
                  className={`cat-option ${active ? "is-active" : ""}`}
                  onClick={() => update({ category })}
                  aria-pressed={active}
                >
                  <span className="cat-box">
                    {active && <Check size={11} aria-hidden="true" />}
                  </span>
                  {category === "All" ? "All categories" : category}
                </button>
              );
            })}
          </div>

          <div className="cat-group">
            <h4>Level</h4>
            {["All", ...levels].map((level) => {
              const active = filters.level === level;
              return (
                <button
                  key={level}
                  type="button"
                  className={`cat-option ${active ? "is-active" : ""}`}
                  onClick={() => update({ level })}
                  aria-pressed={active}
                >
                  <span className="cat-box">
                    {active && <Check size={11} aria-hidden="true" />}
                  </span>
                  {level === "All" ? "All levels" : level}
                </button>
              );
            })}
          </div>

          <div className="cat-group">
            <h4>Price</h4>
            {priceOptions.map((option) => {
              const active = filters.price === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  className={`cat-option ${active ? "is-active" : ""}`}
                  onClick={() => update({ price: option.value })}
                  aria-pressed={active}
                >
                  <span className="cat-radio" />
                  {option.label}
                </button>
              );
            })}
          </div>
        </aside>

        <div id="catalog-results" className="cat-results">
          <div className="cat-toolbar max-[640px]:flex-col max-[640px]:items-start max-[640px]:gap-2.5">
            <p>
              {loading ? (
                "Finding courses…"
              ) : (
                <>
                  <strong>{pluralize(meta.total, "course")}</strong> found
                  {filters.search.trim() && (
                    <>
                      {" "}for <strong>“{filters.search.trim()}”</strong>
                    </>
                  )}
                </>
              )}
            </p>
            <div className="select-field select-field--sort max-[640px]:w-full">
              <label htmlFor="filter-sort">Sort by</label>
              <select
                id="filter-sort"
                className="max-[640px]:w-full"
                value={filters.sort}
                onChange={(event) => update({ sort: event.target.value })}
              >
                <option value="newest">Newest first</option>
                <option value="popular">Most popular</option>
                <option value="price-low">Price: low to high</option>
                <option value="price-high">Price: high to low</option>
                <option value="rating">Highest rated</option>
              </select>
            </div>
          </div>

          {loading && <CardSkeletons count={6} />}

          {!loading && error && (
            <div className="inline-error">
              <div>
                <strong>Courses could not load.</strong>
                <p>{error}</p>
              </div>
              <button
                type="button"
                className="btn btn--dark btn--sm"
                onClick={() => setReloadKey((key) => key + 1)}
              >
                Try again
              </button>
            </div>
          )}

          {!loading && !error && courses.length === 0 && (
            <div className="empty-card">
              <span className="empty-card__icon">
                <Search size={25} aria-hidden="true" />
              </span>
              <h3>No courses match those filters.</h3>
              <p>
                Try a different search, or clear the filters to see every
                course.
              </p>
              <button type="button" className="btn btn--dark" onClick={clearFilters}>
                Clear filters
              </button>
            </div>
          )}

          {!loading && !error && courses.length > 0 && (
            <>
              <div className="course-grid">
                {courses.map((course) => (
                  <CourseCard key={course._id} course={course} />
                ))}
              </div>

              {meta.pages > 1 && (
                <nav className="pagination flex-wrap max-[420px]:gap-2" aria-label="Course pages">
                  <button
                    type="button"
                    className="btn btn--ghost btn--sm"
                    disabled={filters.page <= 1}
                    onClick={() => goToPage(filters.page - 1)}
                  >
                    Previous
                  </button>
                  <div className="pagination__pages flex-wrap justify-center max-[420px]:order-3 max-[420px]:w-full">
                    {pageNumbers.map((page) => (
                      <button
                        key={page}
                        type="button"
                        className={`page-btn ${page === filters.page ? "is-active" : ""}`}
                        onClick={() => goToPage(page)}
                        aria-current={page === filters.page ? "page" : undefined}
                      >
                        {page}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    className="btn btn--ghost btn--sm max-[420px]:order-2"
                    disabled={filters.page >= meta.pages}
                    onClick={() => goToPage(filters.page + 1)}
                  >
                    Next
                  </button>
                </nav>
              )}
            </>
          )}
        </div>
      </section>
    </div>
  );
}
