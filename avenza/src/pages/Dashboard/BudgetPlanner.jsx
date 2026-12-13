import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Calculator, Loader2, Plus, Trash2, Save, Pencil, RefreshCw, ArrowRight,
} from 'lucide-react';
import { budgetApi } from '../../services/api';
import useDocumentTitle from '../../hooks/useDocumentTitle';

const ITEM_TYPES = [
  ['tuition', 'Tuition / course fee'],
  ['hostel', 'Hostel & accommodation'],
  ['travel', 'Travel'],
  ['books', 'Books & materials'],
  ['living', 'Living expenses'],
  ['other', 'Other cost'],
  ['scholarship', 'Scholarship / assistance'],
];

const FREQUENCIES = [
  ['annual', 'Per year'],
  ['monthly', 'Per month'],
  ['one_time', 'One time'],
];

const money = (value) => `₹${Number(value || 0).toLocaleString('en-IN')}`;

const newItem = (itemType = 'tuition', frequency = 'annual') => ({
  itemType,
  amount: '',
  frequency,
  note: '',
});

const DEFAULT_BREAKDOWN = [
  newItem('tuition', 'annual'),
  newItem('hostel', 'annual'),
  newItem('travel', 'annual'),
  newItem('books', 'one_time'),
  newItem('living', 'monthly'),
  newItem('scholarship', 'annual'),
];

const emptyForm = {
  planName: '',
  courseName: '',
  durationYears: 4,
  items: DEFAULT_BREAKDOWN,
};

export default function BudgetPlanner() {
  useDocumentTitle('Budget Planner | Avenza');
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [plans, setPlans] = useState([]);
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [previewing, setPreviewing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const loadPlans = async () => {
    try {
      const result = await budgetApi.list();
      setPlans(result?.items ?? []);
    } catch (loadError) {
      setError(loadError.message || 'Saved budget plans could not be loaded.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    budgetApi.list()
      .then((result) => setPlans(result?.items ?? []))
      .catch((loadError) => setError(loadError.message || 'Saved budget plans could not be loaded.'))
      .finally(() => setLoading(false));
  }, []);

  const patch = (changes) => setForm((current) => ({ ...current, ...changes }));

  const patchItem = (index, changes) => {
    setForm((current) => ({
      ...current,
      items: current.items.map((item, itemIndex) => (itemIndex === index ? { ...item, ...changes } : item)),
    }));
  };

  const addItem = () => patch({ items: [...form.items, newItem()] });
  const removeItem = (index) => patch({ items: form.items.filter((_, itemIndex) => itemIndex !== index) });

  const normalizedItems = () => form.items
    .filter((item) => item.amount !== '' && Number.isFinite(Number(item.amount)))
    .map((item) => ({
      itemType: item.itemType,
      amount: Number(item.amount),
      frequency: item.frequency,
      note: item.note.trim() || null,
    }));

  const runPreview = async () => {
    setError('');
    setMessage('');
    const items = normalizedItems();
    if (!items.length) {
      setError('Add at least one cost item with an amount before previewing.');
      return;
    }
    setPreviewing(true);
    try {
      const data = await budgetApi.preview({
        durationYears: Number(form.durationYears),
        items,
      });
      setPreview(data);
    } catch (previewError) {
      setError(previewError.message || 'The preview could not be calculated.');
    } finally {
      setPreviewing(false);
    }
  };

  const savePlan = async (event) => {
    event.preventDefault();
    setError('');
    setMessage('');
    const items = normalizedItems();
    if (!form.planName.trim()) {
      setError('Give the budget plan a name.');
      return;
    }
    if (!items.length) {
      setError('Add at least one cost item with an amount.');
      return;
    }
    const payload = {
      planName: form.planName.trim(),
      courseName: form.courseName.trim() || null,
      durationYears: Number(form.durationYears),
      items,
    };
    setSaving(true);
    try {
      if (editingId) {
        await budgetApi.update(editingId, payload);
        setMessage('Budget plan updated.');
      } else {
        await budgetApi.create(payload);
        setMessage('Budget plan saved.');
      }
      setForm(emptyForm);
      setEditingId(null);
      setPreview(null);
      await loadPlans();
    } catch (saveError) {
      setError(saveError.message || 'The budget plan could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  const editPlan = (plan) => {
    setEditingId(plan.plan_id);
    setPreview({
      annualCost: plan.annual_cost,
      oneTimeCost: plan.one_time_cost,
      annualAssistance: plan.annual_assistance,
      oneTimeAssistance: plan.one_time_assistance,
      totalCourseCost: plan.total_course_cost,
      totalAssistance: plan.total_assistance,
      remainingExpense: plan.remaining_expense,
      durationYears: plan.duration_years,
    });
    setForm({
      planName: plan.plan_name,
      courseName: plan.course_name ?? '',
      durationYears: Number(plan.duration_years) || 4,
      items: (plan.items ?? []).map((item) => ({
        itemType: item.item_type,
        amount: String(item.amount),
        frequency: item.frequency,
        note: item.note ?? '',
      })),
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const deletePlan = async (plan) => {
    if (!window.confirm(`Delete the "${plan.plan_name}" budget plan?`)) return;
    setError('');
    try {
      await budgetApi.remove(plan.plan_id);
      await loadPlans();
      if (editingId === plan.plan_id) {
        setEditingId(null);
        setForm(emptyForm);
        setPreview(null);
      }
    } catch (deleteError) {
      setError(deleteError.message || 'The budget plan could not be deleted.');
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
          <span className="section-kicker">Education Budget</span>
          <h1 className="dash-welcome-title">Budget planner</h1>
          <p className="dash-welcome-sub">
            Estimate the full cost of a course across all years, subtract scholarships, and keep a saved plan in your
            account.
          </p>
        </div>
        {editingId && (
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => { setEditingId(null); setForm(emptyForm); setPreview(null); }}>
            <RefreshCw size={14} /> Cancel edit
          </button>
        )}
      </div>

      {error && <p className="catalog-error" role="alert">{error}</p>}
      {message && <p className="profile-alert-success" role="status">{message}</p>}

      <div className="budget-layout">
        <form className="budget-panel surface-card" onSubmit={savePlan}>
          <div className="budget-form-grid">
            <label className="budget-field">
              <span>Plan name</span>
              <input
                type="text"
                value={form.planName}
                onChange={(event) => patch({ planName: event.target.value })}
                placeholder="e.g. B.Tech CSE · 4 years"
                maxLength={120}
                required
              />
            </label>
            <label className="budget-field">
              <span>Course (optional)</span>
              <input
                type="text"
                value={form.courseName}
                onChange={(event) => patch({ courseName: event.target.value })}
                placeholder="e.g. B.Tech Computer Science"
                maxLength={120}
              />
            </label>
            <label className="budget-field">
              <span>Duration (years)</span>
              <input
                type="number"
                min="0.5"
                max="10"
                step="0.5"
                value={form.durationYears}
                onChange={(event) => patch({ durationYears: event.target.value })}
                required
              />
            </label>
            <div className="budget-field">
              <span>Preview</span>
              <button type="button" className="btn btn-secondary btn-sm" onClick={runPreview} disabled={previewing}>
                {previewing ? <Loader2 size={14} className="spinning" /> : <Calculator size={14} />}
                <span>{previewing ? 'Calculating…' : 'Calculate totals'}</span>
              </button>
            </div>
          </div>

          <div>
            <span className="section-subheading">Cost items</span>
            <div className="budget-items">
              {form.items.map((item, index) => (
                <div key={index} className="budget-item-row">
                  <label className="budget-field">
                    <span>Type</span>
                    <select value={item.itemType} onChange={(event) => patchItem(index, { itemType: event.target.value })}>
                      {ITEM_TYPES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                    </select>
                  </label>
                  <label className="budget-field">
                    <span>Amount (₹)</span>
                    <input
                      type="number"
                      min="0"
                      value={item.amount}
                      onChange={(event) => patchItem(index, { amount: event.target.value })}
                      placeholder="0"
                    />
                  </label>
                  <label className="budget-field">
                    <span>Frequency</span>
                    <select value={item.frequency} onChange={(event) => patchItem(index, { frequency: event.target.value })}>
                      {FREQUENCIES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                    </select>
                  </label>
                  <button
                    type="button"
                    className="budget-item-remove"
                    onClick={() => removeItem(index)}
                    disabled={form.items.length === 1}
                    aria-label="Remove item"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              ))}
            </div>
            <button type="button" className="btn btn-secondary btn-sm" onClick={addItem} style={{ marginTop: '0.7rem' }}>
              <Plus size={14} /> Add cost item
            </button>
          </div>

          <div className="catalog-card-actions">
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? <Loader2 size={15} className="spinning" /> : <Save size={15} />}
              <span>{editingId ? 'Update plan' : 'Save plan'}</span>
            </button>
          </div>
        </form>

        <aside className="budget-summary surface-card">
          <div>
            <span className="pane-tag">Estimated Summary</span>
            <h2 className="roadmap-progress-title">Full course cost</h2>
          </div>

          {preview ? (
            <>
              <div className="budget-summary-row"><span>Annual cost</span><strong>{money(preview.annualCost)}</strong></div>
              <div className="budget-summary-row"><span>One-time cost</span><strong>{money(preview.oneTimeCost)}</strong></div>
              <div className="budget-summary-row"><span>Annual assistance</span><strong>{money(preview.annualAssistance)}</strong></div>
              <div className="budget-summary-row"><span>One-time assistance</span><strong>{money(preview.oneTimeAssistance)}</strong></div>
              <div className="budget-summary-row"><span>Total course cost</span><strong>{money(preview.totalCourseCost)}</strong></div>
              <div className="budget-summary-row"><span>Total assistance</span><strong>{money(preview.totalAssistance)}</strong></div>
              <div className="budget-summary-row total"><span>Remaining expense</span><strong>{money(preview.remainingExpense)}</strong></div>
              <p className="detail-muted">
                Totals calculated by the stored MySQL function <code>fn_remaining_budget</code>. Figures are estimates.
              </p>
            </>
          ) : (
            <p className="detail-outlook">
              Add at least one cost item and press <strong>Calculate totals</strong> to preview the full multi-year
              expense before saving.
            </p>
          )}

          <div>
            <span className="section-subheading">Saved plans</span>
            {loading ? (
              <div className="catalog-loading"><Loader2 size={16} className="spinning" /> Loading…</div>
            ) : plans.length === 0 ? (
              <p className="detail-muted">No saved plans yet.</p>
            ) : (
              <div className="budget-plan-list">
                {plans.map((plan) => (
                  <div key={plan.plan_id} className="budget-plan-card">
                    <div className="budget-plan-head">
                      <strong>{plan.plan_name}</strong>
                      <span className="catalog-meta-pill emerald">{money(plan.remaining_expense)}</span>
                    </div>
                    <span className="detail-muted">
                      {plan.course_name || 'Course not named'} · {plan.duration_years} yr · total {money(plan.total_course_cost)}
                    </span>
                    <div className="catalog-card-actions">
                      <button type="button" className="catalog-icon-btn" onClick={() => editPlan(plan)} aria-label={`Edit ${plan.plan_name}`}>
                        <Pencil size={14} />
                      </button>
                      <button type="button" className="catalog-icon-btn" onClick={() => deletePlan(plan)} aria-label={`Delete ${plan.plan_name}`}>
                        <Trash2 size={14} />
                      </button>
                      <button type="button" className="catalog-link" onClick={() => editPlan(plan)}>
                        Load <ArrowRight size={13} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>
    </motion.div>
  );
}
