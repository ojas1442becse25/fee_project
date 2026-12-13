import { useEffect, useRef, useState } from 'react';
import { Navigate, useLocation, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  LogIn,
  UserPlus,
  User,
  Mail,
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  Loader2,
  ShieldCheck,
  ArrowLeft,
  ArrowRight,
  Check,
  Brain,
} from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { EMAIL_RE } from '../../services/accountService';
import { authenticate, selectUser } from '../../store/appSlice';
import { getCareerBySlug } from '../../services/careerService';
import Button from '../../components/ui/Button';
import BrandMark from '../../components/ui/BrandMark';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import './Login.css';

const validateField = (field, value, mode) => {
  let error = '';
  if (field === 'name' && mode === 'register') {
    if (!value.trim()) {
      error = 'Display name is required.';
    } else if (value.trim().length < 2) {
      error = 'Name must be at least 2 characters.';
    }
  } else if (field === 'email') {
    const trimmed = value.trim();
    if (!trimmed) {
      error = 'Email address is required.';
    } else if (!EMAIL_RE.test(trimmed)) {
      error = 'Please enter a valid email address (e.g. name@example.com).';
    }
  } else if (field === 'password') {
    if (!value) {
      error = 'Password is required.';
    } else if (mode === 'register') {
      if (value.length < 8) {
        error = 'Password must be at least 8 characters.';
      } else if (!/[A-Za-z]/.test(value) || !/[0-9]/.test(value)) {
        error = 'Password must include letters and at least one number.';
      }
    } else if (value.length < 6) {
      error = 'Password must be at least 6 characters.';
    }
  }
  return error;
};

const WORKSPACE_BENEFITS = [
  'Sync assessment preferences, scores, and profile across devices',
  'Compare career paths, entrance exams, and college fees side by side',
  'Track study milestones, scholarships, budgets, and AI guidance',
];

export default function Login() {
  useDocumentTitle('Sign In / Register | Avenza');

  const dispatch = useDispatch();
  const user = useSelector(selectUser);
  const location = useLocation();
  const showcaseCareer = getCareerBySlug('ai-engineer');

  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const pendingRequest = useRef(null);
  useEffect(() => () => pendingRequest.current?.abort(), []);

  const destination = location.state?.from;
  const from =
    destination?.pathname?.toLowerCase().split('/')[1] === 'dashboard'
      ? { pathname: destination.pathname, search: destination.search, hash: destination.hash }
      : '/dashboard';

  if (user) return <Navigate to={from} replace />;

  const handleBlur = (field) => {
    const value = field === 'name' ? name : field === 'email' ? email : password;
    const error = validateField(field, value, mode);
    setFieldErrors((prev) => ({ ...prev, [field]: error }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    if (pendingRequest.current) return;

    const errors = {};
    if (mode === 'register') {
      const nameErr = validateField('name', name, mode);
      if (nameErr) errors.name = nameErr;
    }
    const emailErr = validateField('email', email, mode);
    if (emailErr) errors.email = emailErr;

    const passErr = validateField('password', password, mode);
    if (passErr) errors.password = passErr;

    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    const request = new AbortController();
    pendingRequest.current = request;
    setIsSubmitting(true);
    try {
      await dispatch(authenticate({ mode, name, email, password, signal: request.signal }));
    } catch (error) {
      if (!request.signal.aborted) setFormError(error.message);
    } finally {
      pendingRequest.current = null;
      if (!request.signal.aborted) setIsSubmitting(false);
    }
  };

  return (
    <div className="login-page page-backdrop">
      <div className="page-grid-overlay" aria-hidden="true" />
      <div className="login-glow login-glow-left" aria-hidden="true" />
      <div className="login-glow login-glow-right" aria-hidden="true" />

      <div className="container login-container">
        {/* Left: Product Workspace Showcase */}
        <aside className="login-showcase">
          <span className="section-kicker">Personal Workspace</span>

          <h2 className="showcase-title">
            Keep your career discovery <span className="text-gradient">organized in one place.</span>
          </h2>

          <p className="showcase-desc">
            Sign in to persist your assessment profile in MySQL, revisit match breakdowns, and manage your saved career shortlist from any device.
          </p>

          <div className="showcase-card surface-card">
            <div className="showcase-card-header">
              <div className="showcase-card-icon">
                <Brain size={20} />
              </div>
              <div className="showcase-card-title-group">
                <span className="showcase-card-label">Featured Career Pathway</span>
                <span className="showcase-card-career">{showcaseCareer.title}</span>
              </div>
              <span className="showcase-live-pill">{showcaseCareer.growth} Growth</span>
            </div>

            <div className="showcase-metrics-row">
              <div className="showcase-metric">
                <span className="metric-num">{showcaseCareer.salary}</span>
                <span className="metric-tag">Sample range</span>
              </div>
              <div className="showcase-metric">
                <span className="metric-num">{showcaseCareer.recommendedStreams.join(', ')}</span>
                <span className="metric-tag">Stream fit</span>
              </div>
              <div className="showcase-metric">
                <span className="metric-num">{showcaseCareer.roadmap.length} Stages</span>
                <span className="metric-tag">Roadmap</span>
              </div>
            </div>
          </div>

          <ul className="showcase-features">
            {WORKSPACE_BENEFITS.map((benefit) => (
              <li key={benefit}>
                <span className="feature-check">
                  <Check size={13} strokeWidth={3} />
                </span>
                <span>{benefit}</span>
              </li>
            ))}
          </ul>

          <div className="showcase-guest-row">
            <Link to="/career-discovery" className="guest-continue-link">
              <span>Or continue as a guest without an account</span>
              <ArrowRight size={15} />
            </Link>
          </div>
        </aside>

        {/* Right: Auth Card */}
        <motion.div
          className="login-card surface-card"
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        >
          <div className="login-brand">
            <div className="login-icon-wrap">
              <BrandMark size={24} />
            </div>
            <h1 className="login-title">
              {mode === 'login' ? 'Welcome back' : 'Create account'}
            </h1>
            <p className="login-subtitle">
              {mode === 'login'
                ? 'Sign in to access your assessment results, saved careers, roadmaps and profile.'
                : 'Create a secure account to track your assessment and saved career roadmaps.'}
            </p>
          </div>

          <div className="login-tabs" role="group" aria-label="Authentication mode">
            <button
              type="button"
              disabled={isSubmitting}
              aria-pressed={mode === 'login'}
              className={`login-tab-btn ${mode === 'login' ? 'active' : ''}`}
              onClick={() => {
                setMode('login');
                setFormError('');
                setFieldErrors({});
              }}
            >
              <LogIn size={15} />
              <span>Sign In</span>
            </button>
            <button
              type="button"
              disabled={isSubmitting}
              aria-pressed={mode === 'register'}
              className={`login-tab-btn ${mode === 'register' ? 'active' : ''}`}
              onClick={() => {
                setMode('register');
                setFormError('');
                setFieldErrors({});
              }}
            >
              <UserPlus size={15} />
              <span>Create Account</span>
            </button>
          </div>

          {formError && (
            <motion.div
              className="login-error"
              role="alert"
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <AlertCircle size={16} className="error-icon" />
              <span>{formError}</span>
            </motion.div>
          )}

          <form className="login-form" onSubmit={handleSubmit} noValidate>
            {mode === 'register' && (
              <div className="login-field">
                <label htmlFor="login-name" className="field-label">
                  Display Name <span className="field-required">*</span>
                </label>
                <div className={`field-input ${fieldErrors.name ? 'has-error' : ''}`}>
                  <User size={17} className="field-icon" aria-hidden="true" />
                  <input
                    id="login-name"
                    type="text"
                    placeholder="e.g. Aarav"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (fieldErrors.name) setFieldErrors((prev) => ({ ...prev, name: '' }));
                    }}
                    onBlur={() => handleBlur('name')}
                    autoComplete="nickname"
                    maxLength={60}
                    aria-invalid={Boolean(fieldErrors.name)}
                    aria-describedby={fieldErrors.name ? 'name-error' : undefined}
                  />
                </div>
                {fieldErrors.name && (
                  <p id="name-error" className="field-error-text" role="alert">
                    <AlertCircle size={13} />
                    <span>{fieldErrors.name}</span>
                  </p>
                )}
              </div>
            )}

            <div className="login-field">
              <label htmlFor="login-email" className="field-label">
                Email <span className="field-required">*</span>
              </label>
              <div className={`field-input ${fieldErrors.email ? 'has-error' : ''}`}>
                <Mail size={17} className="field-icon" aria-hidden="true" />
                <input
                  id="login-email"
                  type="email"
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: '' }));
                  }}
                  onBlur={() => handleBlur('email')}
                  autoComplete="email"
                  aria-invalid={Boolean(fieldErrors.email)}
                  aria-describedby={fieldErrors.email ? 'email-error' : undefined}
                />
              </div>
              {fieldErrors.email && (
                <p id="email-error" className="field-error-text" role="alert">
                  <AlertCircle size={13} />
                  <span>{fieldErrors.email}</span>
                </p>
              )}
            </div>

            <div className="login-field">
              <div className="field-label-row">
                <label htmlFor="login-password" className="field-label">
                  Password <span className="field-required">*</span>
                </label>
                <span className="field-hint">
                  {mode === 'register' ? '8+ chars · letters & numbers' : '8+ characters'}
                </span>
              </div>
              <div className={`field-input password-field ${fieldErrors.password ? 'has-error' : ''}`}>
                <Lock size={17} className="field-icon" aria-hidden="true" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder={mode === 'register' ? 'At least 8 chars (letters + number)' : 'Enter your password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (fieldErrors.password) setFieldErrors((prev) => ({ ...prev, password: '' }));
                  }}
                  onBlur={() => handleBlur('password')}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  aria-invalid={Boolean(fieldErrors.password)}
                  aria-describedby={fieldErrors.password ? 'password-error' : undefined}
                />
                <button
                  type="button"
                  className="field-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
              {fieldErrors.password && (
                <p id="password-error" className="field-error-text" role="alert">
                  <AlertCircle size={13} />
                  <span>{fieldErrors.password}</span>
                </p>
              )}
            </div>

            <Button
              type="submit"
              className="btn-login-submit"
              icon={isSubmitting ? Loader2 : mode === 'login' ? LogIn : UserPlus}
              disabled={isSubmitting}
            >
              {isSubmitting
                ? mode === 'login'
                  ? 'Signing in...'
                  : 'Creating Account...'
                : mode === 'login'
                ? 'Sign In to Dashboard'
                : 'Create Account & Continue'}
            </Button>
          </form>

          <div className="login-security-tag">
            <ShieldCheck size={15} className="security-icon" />
            <span>
              Protected cookie-backed session · Register a new student account or sign in with your workspace email
            </span>
          </div>

          <Link to="/" className="login-link-back">
            <ArrowLeft size={15} />
            <span>Back to Home</span>
          </Link>
        </motion.div>
      </div>
    </div>
  );
}
