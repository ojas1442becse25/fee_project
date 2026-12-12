import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, ChevronDown, HelpCircle, Search, X } from 'lucide-react';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import Footer from '../../components/home/Footer';
import './StaticPages.css';

const FAQS = [
  {
    category: 'Platform',
    q: 'What is Avenza?',
    a: 'Avenza is a career discovery platform that helps students explore career paths based on their interests, strengths, and academic background. It provides personalized career recommendations to guide students toward paths that suit their profile.',
  },
  {
    category: 'Assessment',
    q: 'How does Career Discovery work?',
    a: 'You answer a few questions about your education level, academic stream, interests, strengths, and goals. Based on this information, Avenza analyzes your profile and suggests career paths that align with who you are.',
  },
  {
    category: 'Matching',
    q: 'Are the career recommendations final?',
    a: 'No. The recommendations are meant to help students explore possible career paths and should be used as guidance — not as definitive decisions. Career planning is personal, and Avenza is a starting point to help you think through your options.',
  },
  {
    category: 'Assessment',
    q: 'Can students from different academic streams use Avenza?',
    a: 'Yes. The platform supports students from different education levels and academic streams, including Science (PCM/PCB), Commerce, Arts, and others. The assessment takes your specific background into account when generating recommendations.',
  },
  {
    category: 'Matching',
    q: 'What information is used for recommendations?',
    a: 'Match scores use your academic stream (25 pts), interests (25 pts), strengths & skills (25 pts), career goal, priorities, work style and entrance exam (15 pts), and academic marks (10 pts). Each result explains the exact factors that contributed to its score.',
  },
  {
    category: 'Platform',
    q: 'Is Avenza free to use?',
    a: 'The current version of the platform is available for students to explore career discovery features at no cost. You can complete the assessment and view your career recommendations without any sign-up requirement.',
  },
  {
    category: 'Matching',
    q: 'Can I explore multiple career options?',
    a: 'Yes. Avenza shows you multiple career recommendations ranked by match score, so you can review and compare different paths side by side. You can also save careers to your profile and revisit them later.',
  },
];

const CATEGORIES = ['All', 'Platform', 'Assessment', 'Matching'];

function FAQItem({ item }) {
  const [open, setOpen] = useState(false);

  return (
    <div className={`faq-item surface-card ${open ? 'faq-item--open' : ''}`}>
      <button
        type="button"
        className="faq-question"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
      >
        <div className="faq-q-left">
          <span className="faq-category-chip">{item.category}</span>
          <span className="faq-q-text">{item.q}</span>
        </div>
        <motion.span
          className="faq-chevron"
          animate={{ rotate: open ? 180 : 0 }}
          transition={{ duration: 0.2 }}
        >
          <ChevronDown size={19} />
        </motion.span>
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            className="faq-answer"
            key="answer"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
          >
            <p className="faq-answer-text">{item.a}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function FAQ() {
  useDocumentTitle('FAQ | Avenza');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');

  const query = search.trim().toLowerCase();
  const results = FAQS.filter(({ category: itemCat, q, a }) => {
    const matchesCategory = category === 'All' || itemCat === category;
    if (!matchesCategory) return false;
    return !query || `${q} ${a}`.toLowerCase().includes(query);
  });

  return (
    <div className="static-page page-backdrop">
      <div className="page-grid-overlay" aria-hidden="true" />

      <div className="container-narrow static-inner">
        <motion.header
          className="static-hero"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
        >
          <span className="eyebrow-pill">
            <HelpCircle size={13} />
            <span>Help &amp; FAQ</span>
          </span>
          <h1 className="static-hero-title">Frequently Asked Questions</h1>
          <p className="static-hero-sub">
            Clear answers about how the career assessment, weighted match scores, roadmaps, and browser workspace operate.
          </p>
        </motion.header>

        <div className="faq-controls surface-card">
          <div className="faq-search-row">
            <Search size={17} className="faq-search-icon" aria-hidden="true" />
            <label htmlFor="faq-search" className="sr-only">
              Search frequently asked questions
            </label>
            <input
              id="faq-search"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search questions (e.g. stream, marks, free, compare)..."
              className="faq-search-input"
            />
            {search && (
              <button
                type="button"
                className="faq-clear-btn"
                onClick={() => setSearch('')}
                aria-label="Clear search"
              >
                <X size={15} />
              </button>
            )}
          </div>

          <div className="faq-cat-bar" role="group" aria-label="Filter FAQ by topic">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                className={`faq-cat-pill ${category === cat ? 'active' : ''}`}
                aria-pressed={category === cat}
                onClick={() => setCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="faq-list">
          {results.map((item) => (
            <FAQItem key={item.q} item={item} />
          ))}
          {!results.length && (
            <div className="faq-empty surface-card" role="status">
              <p>No questions match your search.</p>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  setSearch('');
                  setCategory('All');
                }}
              >
                Show All Questions
              </button>
            </div>
          )}
        </div>

        <div className="faq-bottom-cta surface-card">
          <div>
            <h2>Still have a specific question?</h2>
            <p>Prepare an email draft directly to our platform support or academic advising contact.</p>
          </div>
          <Link to="/contact" className="btn btn-primary">
            <span>Go to Contact Page</span>
            <ArrowRight size={16} />
          </Link>
        </div>
      </div>

      <Footer />
    </div>
  );
}
