import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, PlusCircle, RotateCcw } from 'lucide-react';
import api from '../api/client';
import { ItemCard } from '../components/ItemCard';
import { EmptyState } from '../components/EmptyState';
import { ITEM_CATEGORIES } from '../utils/constants';

export function BrowsePage() {
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [type, setType] = useState('all');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [status, setStatus] = useState('open');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);

  const fetchItems = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: '12',
        sort,
      });
      if (type !== 'all') params.set('type', type);
      if (search.trim()) params.set('search', search.trim());
      if (category !== 'all') params.set('category', category);
      if (status !== 'all') params.set('status', status);

      const res = await api.get(`/items?${params.toString()}`);
      setItems(res.data.data.items);
      setPagination(res.data.data.pagination);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [type, search, category, status, sort, page]);

  useEffect(() => {
    const timer = setTimeout(fetchItems, 200);
    return () => clearTimeout(timer);
  }, [fetchItems]);

  const resetFilters = () => {
    setType('all');
    setSearch('');
    setCategory('all');
    setStatus('open');
    setSort('newest');
    setPage(1);
  };

  return (
    <div className="container page-section">
      <div className="page-header">
        <div>
          <h1 className="page-title">Browse Reports</h1>
          <p className="page-subtitle">
            {pagination.total} item report{pagination.total === 1 ? '' : 's'} matching your filters
          </p>
        </div>
        <Link to="/report" className="btn btn-primary">
          <PlusCircle size={17} /> Report Item
        </Link>
      </div>

      <div className="type-tabs" role="tablist" aria-label="Filter by report type">
        {[
          { key: 'all', label: 'All Reports' },
          { key: 'lost', label: 'Lost Items' },
          { key: 'found', label: 'Found Items' },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={type === tab.key}
            className={`type-tab ${type === tab.key ? 'active' : ''}`}
            onClick={() => {
              setType(tab.key);
              setPage(1);
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="filter-bar">
        <div className="input-with-icon">
          <Search size={16} />
          <input
            type="text"
            className="input"
            placeholder="Search title, keyword, brand, location..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>

        <select
          className="select"
          aria-label="Filter by category"
          value={category}
          onChange={(e) => {
            setCategory(e.target.value);
            setPage(1);
          }}
        >
          <option value="all">All Categories</option>
          {ITEM_CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>

        <select
          className="select"
          aria-label="Filter by status"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
        >
          <option value="open">Open Only</option>
          <option value="resolved">Resolved Only</option>
          <option value="all">All Statuses</option>
        </select>

        <select
          className="select"
          aria-label="Sort reports"
          value={sort}
          onChange={(e) => setSort(e.target.value)}
        >
          <option value="newest">Newest Reported</option>
          <option value="recent_event">Most Recent Date</option>
          <option value="oldest">Oldest First</option>
          <option value="title">Title (A–Z)</option>
        </select>

        <button type="button" className="btn btn-secondary" onClick={resetFilters} title="Reset filters">
          <RotateCcw size={15} /> Reset
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <div className="spinner" />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No matching reports found"
          description="Try broadening your search terms, changing the category, or switching the status filter."
          action={
            <button type="button" className="btn btn-secondary" onClick={resetFilters}>
              Clear all filters
            </button>
          }
        />
      ) : (
        <>
          <div className="items-grid">
            {items.map((item) => (
              <ItemCard key={item._id} item={item} />
            ))}
          </div>

          {pagination.totalPages > 1 && (
            <div className="pagination">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                Previous
              </button>
              <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', padding: '0 0.5rem' }}>
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
