import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Route, Loader2, CheckCircle2, ArrowRight, RefreshCw, Compass, Trophy, Plus, Trash2,
} from 'lucide-react';
import { aiApi, roadmapApi } from '../../services/api';
import { fetchCareers } from '../../services/careerService';
import CatalogSkeleton from '../../components/ui/CatalogSkeleton';
import useDocumentTitle from '../../hooks/useDocumentTitle';

async function fetchDetailedRoadmaps() {
  const progress = await roadmapApi.progress();
  const list = progress?.items ?? [];
  return Promise.all(list.map(async (item) => {
    try {
      const detail = await roadmapApi.detail(item.careerSlug);
      return {
        ...item,
        description: detail.roadmap?.description ?? '',
        steps: detail.steps ?? [],
      };
    } catch {
      return { ...item, description: '', steps: [] };
    }
  }));
}

export default function RoadmapProgress() {
  useDocumentTitle('Roadmap Progress | Avenza');
  const [cards, setCards] = useState([]);
  const [aiRoadmaps, setAiRoadmaps] = useState([]);
  const [allCareers, setAllCareers] = useState([]);
  const [pickSlug, setPickSlug] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyStep, setBusyStep] = useState(null);
  const [adding, setAdding] = useState(false);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const detailed = await fetchDetailedRoadmaps();
      setCards(detailed);
    } catch (loadError) {
      setError(loadError.message || 'Roadmap progress could not be loaded.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDetailedRoadmaps()
      .then((detailed) => setCards(detailed))
      .catch((loadError) => setError(loadError.message || 'Roadmap progress could not be loaded.'))
      .finally(() => setLoading(false));
    fetchCareers({ page: 1, limit: 60, sort: 'title' })
      .then((res) => {
        const items = res?.items ?? [];
        setAllCareers(items);
        if (items.length) setPickSlug(items[0].slug);
      })
      .catch(() => {});
    aiApi.savedRoadmaps()
      .then((res) => setAiRoadmaps(res?.items ?? []))
      .catch(() => {});
  }, []);

  const openRoadmapCard = async () => {
    if (!pickSlug) return;
    if (cards.some((card) => card.careerSlug === pickSlug)) return;
    setAdding(true);
    setError('');
    try {
      const detail = await roadmapApi.detail(pickSlug);
      setCards((current) => [
        {
          careerSlug: detail.career?.slug ?? pickSlug,
          careerTitle: detail.career?.title ?? pickSlug,
          totalSteps: detail.total ?? (detail.steps?.length ?? 0),
          completedSteps: detail.completed ?? 0,
          completionPct: detail.completionPct ?? 0,
          description: detail.roadmap?.description ?? '',
          steps: detail.steps ?? [],
        },
        ...current,
      ]);
    } catch (openError) {
      setError(openError.message || 'That roadmap could not be opened.');
    } finally {
      setAdding(false);
    }
  };

  const toggleStep = async (careerSlug, step) => {
    setBusyStep(step.id);
    try {
      const result = await roadmapApi.toggleStep(step.id, !step.completed);
      setCards((current) => current.map((card) => {
        if (card.careerSlug !== careerSlug) return card;
        return {
          ...card,
          completedSteps: result.completedSteps,
          totalSteps: result.totalSteps,
          completionPct: result.completionPct,
          steps: card.steps.map((item) => (item.id === step.id
            ? { ...item, completed: result.completed }
            : item)),
        };
      }));
    } catch (toggleError) {
      setError(toggleError.message || 'That roadmap step could not be updated.');
    } finally {
      setBusyStep(null);
    }
  };

  const resetRoadmap = async (careerSlug) => {
    setLoading(true);
    try {
      await roadmapApi.reset(careerSlug);
      await load();
    } catch (resetError) {
      setError(resetError.message || 'The roadmap could not be reset.');
      setLoading(false);
    }
  };

  return (
    <motion.div
      className="dash-home"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
    >
      <div className="dash-page-header surface-card dash-page-header-row">
        <div>
          <span className="section-kicker">Learning Roadmaps</span>
          <h1 className="dash-welcome-title">Roadmap progress</h1>
          <p className="dash-welcome-sub">
            Check off milestones as you progress. Updates save automatically to your account across devices.
          </p>
        </div>
        <Link to="/careers" className="btn btn-secondary btn-sm">
          <Compass size={15} />
          <span>Explore careers</span>
        </Link>
      </div>

      {error && <p className="catalog-error" role="alert">{error}</p>}

      {allCareers.length > 0 && (
        <div className="catalog-controls surface-card">
          <label className="catalog-field" style={{ flex: '1 1 240px' }}>
            <span>Start or open a career roadmap</span>
            <select value={pickSlug} onChange={(event) => setPickSlug(event.target.value)}>
              {allCareers.map((career) => (
                <option key={career.slug} value={career.slug}>
                  {career.title} ({career.category})
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={openRoadmapCard}
            disabled={adding || cards.some((card) => card.careerSlug === pickSlug)}
          >
            {adding ? <Loader2 size={14} className="spinning" /> : <Plus size={14} />}
            <span>
              {cards.some((card) => card.careerSlug === pickSlug) ? 'Already tracked' : 'Track roadmap'}
            </span>
          </button>
        </div>
      )}

      {loading ? (
        <CatalogSkeleton variant="rows" count={3} />
      ) : cards.length === 0 ? (
        <div className="catalog-empty surface-card">
          <Route size={28} />
          <strong>No roadmap started yet.</strong>
          <p>Open any career roadmap and complete your first step to start tracking progress here.</p>
          <Link to="/careers" className="btn btn-primary btn-sm">
            <span>Find a career</span>
            <ArrowRight size={15} />
          </Link>
        </div>
      ) : (
        <div className="roadmap-progress-list">
          {cards.map((card) => (
            <section key={card.careerSlug} className="roadmap-progress-card surface-card">
              <div className="roadmap-progress-head">
                <div>
                  <h2 className="roadmap-progress-title">{card.careerTitle}</h2>
                  <span className="roadmap-progress-meta">
                    {card.completedSteps} of {card.totalSteps} steps complete
                    {card.lastCompletedAt ? ` · last update ${new Date(card.lastCompletedAt).toLocaleDateString()}` : ''}
                  </span>
                </div>
                <div className="catalog-card-actions">
                  <span className="catalog-meta-pill emerald">
                    <Trophy size={12} /> {card.completionPct}%
                  </span>
                  <Link to={`/career/${card.careerSlug}`} className="catalog-link">
                    Open career <ArrowRight size={14} />
                  </Link>
                </div>
              </div>

              <div className="progress-track" aria-hidden="true">
                <div className="progress-fill" style={{ width: `${card.completionPct}%` }} />
              </div>

              {card.description && <p className="detail-outlook">{card.description}</p>}

              <div className="roadmap-step-list">
                {card.steps.map((step) => (
                  <label
                    key={step.id}
                    className={`roadmap-check-row ${step.completed ? 'done' : ''}`}
                  >
                    <input
                      type="checkbox"
                      checked={step.completed}
                      disabled={busyStep === step.id}
                      onChange={() => toggleStep(card.careerSlug, step)}
                    />
                    <span className="roadmap-check-copy">
                      <span className="roadmap-check-head">
                        <strong>{String(step.stepNo).padStart(2, '0')} · {step.title}</strong>
                        {step.durationWeeks ? (
                          <span className="roadmap-duration-pill">{step.durationWeeks} weeks</span>
                        ) : null}
                      </span>
                      <small>{step.description}</small>
                      {(step.activity || step.resource) && (
                        <span className="roadmap-check-tags">
                          {step.activity && <span>Activity: {step.activity}</span>}
                          {step.resource && <span>Resource: {step.resource}</span>}
                        </span>
                      )}
                    </span>
                    {step.completed && <CheckCircle2 size={17} className="progress-check-icon" />}
                  </label>
                ))}
              </div>

              <div className="roadmap-progress-foot">
                <span className="detail-muted">
                  Progress synced automatically to your account.
                </span>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => resetRoadmap(card.careerSlug)}
                >
                  <RefreshCw size={14} />
                  <span>Reset roadmap</span>
                </button>
              </div>
            </section>
          ))}
        </div>
      )}

      {aiRoadmaps.length > 0 && (
        <div className="roadmap-progress-list">
          <div className="roadmap-progress-head">
            <div>
              <span className="section-kicker">Personalized AI Pathways</span>
              <h2 className="roadmap-progress-title" style={{ marginTop: '0.45rem' }}>
                Personalized AI Pathways ({aiRoadmaps.length})
              </h2>
            </div>
          </div>

          {aiRoadmaps.map((rm) => (
            <section key={rm.id} className="roadmap-progress-card surface-card">
              <div className="roadmap-progress-head">
                <div>
                  <h3 className="roadmap-progress-title">{rm.title}</h3>
                  <span className="roadmap-progress-meta">
                    {rm.careerTitle} · {rm.steps.length} milestones
                    {rm.weeklyHours ? ` · ${rm.weeklyHours} hrs/week` : ''}
                    {rm.targetTimeline ? ` · ${rm.targetTimeline}` : ''}
                    {rm.modelUsed ? ` · ${rm.modelUsed}` : ''}
                  </span>
                </div>
                <div className="catalog-card-actions">
                  <Link to={`/career/${rm.careerSlug}`} className="catalog-link">
                    Base career <ArrowRight size={14} />
                  </Link>
                  <button
                    type="button"
                    className="catalog-icon-btn"
                    onClick={async () => {
                      try {
                        await aiApi.deleteSavedRoadmap(rm.id);
                        setAiRoadmaps((current) => current.filter((item) => item.id !== rm.id));
                      } catch (err) {
                        setError(err?.message || 'Saved AI roadmap could not be deleted.');
                      }
                    }}
                    aria-label={`Delete ${rm.title}`}
                    title="Delete AI roadmap"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
              {rm.summary && <p className="detail-outlook">{rm.summary}</p>}
              <div className="roadmap-step-list">
                {rm.steps.map((step) => (
                  <div key={step.id ?? step.stepNumber} className="roadmap-check-row">
                    <span className="tree-node-badge">{String(step.stepNumber).padStart(2, '0')}</span>
                    <span className="roadmap-check-copy">
                      <strong>{step.title} · {step.estimatedDuration}</strong>
                      <small>{step.description}</small>
                      {step.practicalActivity && <small>Activity: {step.practicalActivity}</small>}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </motion.div>
  );
}
