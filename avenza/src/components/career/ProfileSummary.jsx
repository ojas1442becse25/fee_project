import { motion } from 'framer-motion';
import { Sparkles, Check, User, GraduationCap, Compass, ArrowRight } from 'lucide-react';
import Button from '../ui/Button';

const ProfileSummary = ({ formData, onSubmit, submitting = false }) => {
  const selectedInterests = formData.interests || [];
  const selectedSkills = formData.skills || [];
  const selectedPriorities = formData.priorities || [];

  return (
    <div className="question-section profile-summary-section">
      <motion.div
        className="summary-header-new"
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.35 }}
      >
        <div className="summary-icon-new">
          <Sparkles size={26} strokeWidth={2.2} />
        </div>
        <h2 className="question-heading">Your Profile is Ready for Matching</h2>
        <p className="question-subtext">
          Review your profile dossier below before our engine calculates your tailored career fit scores.
        </p>
      </motion.div>

      <div className="summary-stats">
        <div className="summary-stat-item">
          <span className="stat-number">{selectedInterests.length}</span>
          <span className="stat-label">Interests</span>
        </div>
        <div className="summary-stat-item">
          <span className="stat-number">{selectedSkills.length}</span>
          <span className="stat-label">Key Strengths</span>
        </div>
        <div className="summary-stat-item">
          <span className="stat-number">{selectedPriorities.length}</span>
          <span className="stat-label">Priorities</span>
        </div>
        <div className="summary-stat-item">
          <span className="stat-number">{formData.marks || 75}%</span>
          <span className="stat-label">Academic Score</span>
        </div>
      </div>

      <div className="summary-card-new">
        <div className="summary-row-new">
          <User size={18} className="summary-row-icon" />
          <div className="summary-item-content">
            <span className="summary-label-new">Candidate</span>
            <span className="summary-value-new">{formData.name || 'Student Candidate'}</span>
          </div>
        </div>

        <div className="summary-row-new">
          <GraduationCap size={18} className="summary-row-icon" />
          <div className="summary-item-content">
            <span className="summary-label-new">Education Stage &amp; Stream</span>
            <span className="summary-value-new">
              {formData.class || '12th'} · {formData.stream || 'Science'}
            </span>
          </div>
        </div>

        <div className="summary-row-new">
          <Compass size={18} className="summary-row-icon" />
          <div className="summary-item-content">
            <span className="summary-label-new">Career Goal &amp; Target Exam</span>
            <span className="summary-value-new">
              {formData.careerGoal || 'Technology'} ({formData.entranceExam || 'Direct Entry'})
            </span>
          </div>
        </div>

        {selectedInterests.length > 0 && (
          <div className="summary-chips-row">
            <span className="summary-chips-label">Primary Interests</span>
            <div className="summary-chips-container">
              {selectedInterests.map((interest) => (
                <span key={interest} className="summary-chip interest">
                  <Check size={12} /> {interest}
                </span>
              ))}
            </div>
          </div>
        )}

        {selectedSkills.length > 0 && (
          <div className="summary-chips-row">
            <span className="summary-chips-label">Core Strengths</span>
            <div className="summary-chips-container">
              {selectedSkills.map((skill) => (
                <span key={skill} className="summary-chip strength">
                  <Check size={12} /> {skill}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="summary-submit-wrap">
        <Button
          size="lg"
          className="btn-glow"
          onClick={onSubmit}
          disabled={submitting}
          icon={Sparkles}
          trailingIcon={ArrowRight}
        >
          {submitting ? 'Calculating Matches…' : 'Find My Career Matches'}
        </Button>
      </div>
    </div>
  );
};

export default ProfileSummary;
