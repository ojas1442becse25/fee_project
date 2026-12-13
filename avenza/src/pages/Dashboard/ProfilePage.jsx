import { useState } from 'react';
import { motion } from 'framer-motion';
import { Save, Check, AlertCircle, CheckCircle2, User, GraduationCap, Sparkles } from 'lucide-react';
import Button from '../../components/ui/Button';
import { assessmentQuestions } from '../../data/assessmentQuestions';
import { useDispatch, useSelector } from 'react-redux';
import { validateProfileInput } from '../../services/profileService';
import { selectProfile, selectUser, updateProfile } from '../../store/appSlice';

const ProfilePage = () => {
  const dispatch = useDispatch();
  const user = useSelector(selectUser);
  const globalProfile = useSelector(selectProfile);

  const [localProfile, setLocalProfile] = useState(() => ({
    name: globalProfile?.name || user?.name || '',
    email: '',
    education: globalProfile?.education || globalProfile?.class || '12th',
    stream: globalProfile?.stream || 'PCM',
    interests: globalProfile?.interests || [],
    skills: globalProfile?.skills || [],
    marks: globalProfile?.marks !== undefined ? globalProfile.marks : 75,
    careerGoal: globalProfile?.careerGoal || 'Technology',
    entranceExam: globalProfile?.entranceExam || '',
    priorities: globalProfile?.priorities || [],
    workPreferences: globalProfile?.workPreferences || [],
  }));

  const [errors, setErrors] = useState({});
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  const interestOptions = assessmentQuestions[2].options;
  const strengthOptions = assessmentQuestions[3].strengths;
  const streams = assessmentQuestions[1].streams;
  const careerGoalOptions = assessmentQuestions[4].careerGoals;

  const validate = () => {
    const errs = validateProfileInput(localProfile);
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleChange = (field, value) => {
    setSaved(false);
    setLocalProfile((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  const toggleArrayItem = (field, value) => {
    setSaved(false);
    setLocalProfile((prev) => {
      const list = prev[field] || [];
      const has = list.includes(value);
      return {
        ...prev,
        [field]: has ? list.filter((x) => x !== value) : [...list, value],
      };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving || !validate()) return;
    setSaving(true);
    setSaved(false);
    try {
      await dispatch(
        updateProfile({
          ...localProfile,
          class: localProfile.education,
          name: localProfile.name.trim(),
          email: localProfile.email.trim(),
          marks: Number(localProfile.marks),
          entranceExam: localProfile.entranceExam,
          priorities: localProfile.priorities,
          workPreferences: localProfile.workPreferences,
        })
      );
      setLocalProfile((previous) => ({ ...previous, email: '' }));
      setSaved(true);
    } catch (error) {
      setErrors({ form: error.message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <motion.div
      className="dash-home"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
    >
      <div className="dash-page-header surface-card">
        <span className="section-kicker">Profile &amp; Preferences</span>
        <h1 className="dash-welcome-title">My Profile</h1>
        <p className="dash-welcome-sub">
          Update your identity, academic credentials, interests, and strengths. Changes immediately apply to career match scoring.
        </p>
      </div>

      <form className="profile-form" onSubmit={handleSubmit} noValidate>
        {/* Account & Identity Card */}
        <section className="profile-card surface-card">
          <div className="profile-card-head">
            <User size={18} />
            <h2>Account Identity</h2>
          </div>

          <div className="profile-row">
            <label className="profile-field" htmlFor="profile-name">
              <span className="field-label">
                Display Name <span className="field-required">*</span>
              </span>
              <input
                id="profile-name"
                type="text"
                maxLength={60}
                value={localProfile.name}
                onChange={(e) => handleChange('name', e.target.value)}
                className={errors.name ? 'has-error' : ''}
                aria-invalid={Boolean(errors.name)}
                aria-describedby={errors.name ? 'profile-name-err' : undefined}
              />
              {errors.name && (
                <span id="profile-name-err" className="field-error-text" role="alert">
                  <AlertCircle size={13} />
                  <span>{errors.name}</span>
                </span>
              )}
            </label>

            <label className="profile-field" htmlFor="profile-email">
              <span className="field-label">Update Account Email</span>
              <input
                id="profile-email"
                type="email"
                placeholder="Leave blank to keep current email"
                value={localProfile.email}
                onChange={(e) => handleChange('email', e.target.value)}
                className={errors.email ? 'has-error' : ''}
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? 'profile-email-err' : undefined}
              />
              {errors.email && (
                <span id="profile-email-err" className="field-error-text" role="alert">
                  <AlertCircle size={13} />
                  <span>{errors.email}</span>
                </span>
              )}
            </label>
          </div>
        </section>

        {/* Academic Background Card */}
        <section className="profile-card surface-card">
          <div className="profile-card-head">
            <GraduationCap size={18} />
            <h2>Academics &amp; Career Target</h2>
          </div>

          <div className="profile-row profile-row-4">
            <label className="profile-field" htmlFor="profile-edu">
              <span className="field-label">Education Level</span>
              <select
                id="profile-edu"
                value={localProfile.education}
                onChange={(e) => handleChange('education', e.target.value)}
              >
                {assessmentQuestions[0].educationLevels.map((level) => (
                  <option key={level} value={level}>
                    {level}
                  </option>
                ))}
              </select>
            </label>

            <label className="profile-field" htmlFor="profile-stream">
              <span className="field-label">Stream</span>
              <select
                id="profile-stream"
                value={localProfile.stream}
                onChange={(e) => handleChange('stream', e.target.value)}
              >
                {streams.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>

            <label className="profile-field" htmlFor="profile-goal">
              <span className="field-label">Career Goal</span>
              <select
                id="profile-goal"
                value={localProfile.careerGoal}
                onChange={(e) => handleChange('careerGoal', e.target.value)}
              >
                {careerGoalOptions.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </label>

            <label className="profile-field" htmlFor="profile-marks">
              <span className="field-label">
                Academic Marks (%) <span className="field-required">*</span>
              </span>
              <input
                id="profile-marks"
                type="number"
                min="0"
                max="100"
                step="any"
                value={localProfile.marks}
                onChange={(e) => handleChange('marks', e.target.value)}
                className={errors.marks ? 'has-error' : ''}
                aria-invalid={Boolean(errors.marks)}
                aria-describedby={errors.marks ? 'profile-marks-err' : undefined}
              />
              {errors.marks && (
                <span id="profile-marks-err" className="field-error-text" role="alert">
                  <AlertCircle size={13} />
                  <span>{errors.marks}</span>
                </span>
              )}
            </label>
          </div>
        </section>

        {/* Interests & Strengths Card */}
        <section className="profile-card surface-card">
          <div className="profile-card-head">
            <Sparkles size={18} />
            <h2>Interests &amp; Strengths</h2>
          </div>

          <fieldset className="profile-section">
            <legend className="profile-section-title">Interests ({localProfile.interests.length})</legend>
            <div className="profile-chip-grid" role="group" aria-label="Interests list">
              {interestOptions.map((opt) => {
                const selected = localProfile.interests.includes(opt.label);
                return (
                  <button
                    type="button"
                    key={opt.label}
                    className={selected ? 'profile-chip profile-chip-selected' : 'profile-chip'}
                    onClick={() => toggleArrayItem('interests', opt.label)}
                    aria-pressed={selected}
                  >
                    {selected && <Check size={14} />}
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          <fieldset className="profile-section">
            <legend className="profile-section-title">Strengths ({localProfile.skills.length})</legend>
            <div className="profile-chip-grid" role="group" aria-label="Strengths list">
              {strengthOptions.map((opt) => {
                const selected = localProfile.skills.includes(opt.label);
                return (
                  <button
                    type="button"
                    key={opt.label}
                    className={selected ? 'profile-chip profile-chip-selected' : 'profile-chip'}
                    onClick={() => toggleArrayItem('skills', opt.label)}
                    aria-pressed={selected}
                  >
                    {selected && <Check size={14} />}
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>
        </section>

        {errors.form && (
          <div className="profile-alert-error" role="alert">
            <AlertCircle size={16} />
            <span>{errors.form}</span>
          </div>
        )}

        {saved && (
          <div className="profile-alert-success" role="status">
            <CheckCircle2 size={16} />
            <span>Profile updated and synchronized across your workspace.</span>
          </div>
        )}

        <div className="profile-submit-bar">
          <Button type="submit" icon={Save} disabled={saving}>
            {saving ? 'Saving Changes…' : 'Save Profile'}
          </Button>
        </div>
      </form>
    </motion.div>
  );
};

export default ProfilePage;
