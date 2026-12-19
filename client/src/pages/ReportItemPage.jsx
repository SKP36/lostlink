import { useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Upload, X, Sparkles, AlertCircle, PackageCheck, ArrowRight } from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/ToastProvider';
import { MatchCard } from '../components/MatchCard';
import { ITEM_CATEGORIES, SUGGESTED_LOCATIONS } from '../utils/constants';

const todayISO = () => new Date().toISOString().split('T')[0];

export function ReportItemPage() {
  const [searchParams] = useSearchParams();
  const initialType = searchParams.get('type') === 'found' ? 'found' : 'lost';
  const navigate = useNavigate();
  const { fetchNotifications } = useAuth();
  const toast = useToast();
  const fileInputRef = useRef(null);

  const [form, setForm] = useState({
    type: initialType,
    title: '',
    description: '',
    category: ITEM_CATEGORIES[0],
    location: '',
    locationDetail: '',
    dateOccurred: todayISO(),
    color: '',
    brand: '',
    contactPreference: 'platform',
  });
  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [createdResult, setCreatedResult] = useState(null);

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleFileSelect = (file) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file (JPG, PNG, WEBP, or GIF).');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Image must be 5 MB or smaller.');
      return;
    }
    setError('');
    setImageFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const clearImage = () => {
    setImageFile(null);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const fd = new FormData();
      Object.entries(form).forEach(([key, val]) => {
        if (val !== undefined && val !== null) fd.append(key, val);
      });
      if (imageFile) {
        fd.append('image', imageFile);
      }

      const res = await api.post('/items', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      await fetchNotifications();
      const { item, matches } = res.data.data;

      if (matches && matches.length > 0) {
        setCreatedResult({ item, matches });
        toast.success(`Report posted! ${matches.length} Smart Match${matches.length > 1 ? 'es' : ''} found!`);
      } else {
        toast.success('Report published successfully.');
        navigate(`/items/${item._id}`);
      }
    } catch (err) {
      setError(err.message);
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (createdResult) {
    return (
      <div className="container page-section">
        <div className="form-card" style={{ maxWidth: 920 }}>
          <div className="alert alert-match">
            <Sparkles size={20} style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <strong>
                Smart Match found {createdResult.matches.length} potential match
                {createdResult.matches.length > 1 ? 'es' : ''} right away!
              </strong>
              <div style={{ fontSize: '0.88rem', marginTop: '0.25rem' }}>
                We&apos;ve also notified the other reporter{createdResult.matches.length > 1 ? 's' : ''}. Review the
                suggestions below or view your published report.
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '1.5rem' }}>
            {createdResult.matches.map((match) => (
              <MatchCard key={match._id} match={match} />
            ))}
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', flexWrap: 'wrap' }}>
            <Link to="/matches" className="btn btn-secondary">
              Open Smart Matches Center
            </Link>
            <Link to={`/items/${createdResult.item._id}`} className="btn btn-primary">
              View My Report <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container page-section">
      <div className="form-card">
        <div style={{ marginBottom: '1.5rem' }}>
          <h1 className="page-title">Report a Lost or Found Item</h1>
          <p className="page-subtitle">
            Detailed descriptions help our Smart Match engine find potential matches immediately.
          </p>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="type-selector">
            <button
              type="button"
              className={`type-tile ${form.type === 'lost' ? 'selected-lost' : ''}`}
              onClick={() => updateField('type', 'lost')}
            >
              <div className="type-tile-title" style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', color: 'var(--lost-text)' }}>
                <AlertCircle size={19} /> I Lost an Item
              </div>
              <div className="type-tile-desc">Post details so finders can return it to you.</div>
            </button>

            <button
              type="button"
              className={`type-tile ${form.type === 'found' ? 'selected-found' : ''}`}
              onClick={() => updateField('type', 'found')}
            >
              <div className="type-tile-title" style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', color: 'var(--found-text)' }}>
                <PackageCheck size={19} /> I Found an Item
              </div>
              <div className="type-tile-desc">Help locate the rightful owner safely.</div>
            </button>
          </div>

          <div className="form-grid">
            <div className="form-group full">
              <label className="form-label" htmlFor="title">
                Item Title *
              </label>
              <input
                id="title"
                className="input"
                type="text"
                required
                minLength={3}
                maxLength={100}
                placeholder={
                  form.type === 'lost'
                    ? 'e.g., Black Leather Wallet'
                    : 'e.g., Found Black Wallet near Library'
                }
                value={form.title}
                onChange={(e) => updateField('title', e.target.value)}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="category">
                Category *
              </label>
              <select
                id="category"
                className="select"
                value={form.category}
                onChange={(e) => updateField('category', e.target.value)}
              >
                {ITEM_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="dateOccurred">
                Date {form.type === 'lost' ? 'Lost' : 'Found'} *
              </label>
              <input
                id="dateOccurred"
                className="input"
                type="date"
                required
                max={todayISO()}
                value={form.dateOccurred}
                onChange={(e) => updateField('dateOccurred', e.target.value)}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="location">
                Location *
              </label>
              <input
                id="location"
                className="input"
                type="text"
                list="campus-locations"
                required
                placeholder="e.g., Central Library"
                value={form.location}
                onChange={(e) => updateField('location', e.target.value)}
              />
              <datalist id="campus-locations">
                {SUGGESTED_LOCATIONS.map((loc) => (
                  <option key={loc} value={loc} />
                ))}
              </datalist>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="locationDetail">
                Specific Area (optional)
              </label>
              <input
                id="locationDetail"
                className="input"
                type="text"
                placeholder="e.g., 2nd floor reading zone"
                value={form.locationDetail}
                onChange={(e) => updateField('locationDetail', e.target.value)}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="color">
                Primary Color (optional)
              </label>
              <input
                id="color"
                className="input"
                type="text"
                placeholder="e.g., Black, Navy Blue, Silver"
                value={form.color}
                onChange={(e) => updateField('color', e.target.value)}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="brand">
                Brand / Make (optional)
              </label>
              <input
                id="brand"
                className="input"
                type="text"
                placeholder="e.g., Fossil, Apple, Sony"
                value={form.brand}
                onChange={(e) => updateField('brand', e.target.value)}
              />
            </div>

            <div className="form-group full">
              <label className="form-label" htmlFor="description">
                Description *
              </label>
              <textarea
                id="description"
                className="textarea"
                required
                minLength={10}
                maxLength={1500}
                placeholder="Describe distinguishing marks, stickers, contents, or context to help verify ownership and improve match accuracy."
                value={form.description}
                onChange={(e) => updateField('description', e.target.value)}
              />
              <span className="form-hint">Tip: Do not publicly reveal private ID numbers — save those for ownership claim verification.</span>
            </div>

            <div className="form-group full">
              <label className="form-label">Item Photograph (optional, max 5 MB)</label>
              <div
                className="dropzone"
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  handleFileSelect(e.dataTransfer.files?.[0]);
                }}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  style={{ display: 'none' }}
                  onChange={(e) => handleFileSelect(e.target.files?.[0])}
                />
                {!previewUrl ? (
                  <div>
                    <Upload size={26} color="var(--primary)" style={{ margin: '0 auto 0.45rem' }} />
                    <div style={{ fontWeight: 600 }}>Click to upload or drag &amp; drop an image</div>
                    <div className="form-hint">JPG, PNG, WEBP, or GIF up to 5 MB</div>
                  </div>
                ) : (
                  <div className="upload-preview" onClick={(e) => e.stopPropagation()}>
                    <img src={previewUrl} alt="Upload preview" />
                    <button
                      type="button"
                      className="btn btn-sm btn-lost"
                      style={{ position: 'absolute', top: 8, right: 8 }}
                      onClick={clearImage}
                    >
                      <X size={14} /> Remove
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="contactPreference">
                Contact Visibility
              </label>
              <select
                id="contactPreference"
                className="select"
                value={form.contactPreference}
                onChange={(e) => updateField('contactPreference', e.target.value)}
              >
                <option value="platform">Keep private (coord via Admin)</option>
                <option value="email">Show my email to signed-in users</option>
                <option value="phone">Show my phone to signed-in users</option>
              </select>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1rem' }}>
            <button type="button" className="btn btn-secondary" onClick={() => navigate(-1)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary btn-lg" disabled={submitting}>
              {submitting ? 'Publishing & Scanning Matches...' : 'Publish Report'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
