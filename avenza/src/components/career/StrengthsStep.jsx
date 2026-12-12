import OptionCard from '../ui/OptionCard';
import { assessmentQuestions } from '../../data/assessmentQuestions';
import { Sparkles, AlertCircle } from 'lucide-react';

const StrengthsStep = ({ formData, toggleOption }) => {
  const question = assessmentQuestions.find((q) => q.id === 'strengths');
  const selectedSkillsCount = formData.skills?.length || 0;

  return (
    <div className="question-section">
      <div className="step-heading-with-counter">
        <h2 className="question-heading">What are you good at?</h2>
        <span className={`selection-counter-pill ${selectedSkillsCount > 0 ? 'valid' : 'pending'}`}>
          {selectedSkillsCount > 0 ? (
            <>
              <Sparkles size={13} />
              <span>{selectedSkillsCount} strengths chosen</span>
            </>
          ) : (
            <>
              <AlertCircle size={13} />
              <span>Choose at least 1</span>
            </>
          )}
        </span>
      </div>
      <p className="question-subtext">
        Select your key strengths. Choose at least one to continue.
      </p>

      <div className="strength-grid-pro" role="group" aria-label="Key strengths">
        {question.strengths.map(({ label, description, icon }) => (
          <OptionCard
            key={label}
            label={label}
            description={description}
            icon={icon}
            variant="strength"
            selected={formData.skills?.includes(label)}
            onSelect={() => toggleOption('skills', label)}
          />
        ))}
      </div>

      <div className="question-group" style={{ marginTop: '2.25rem' }}>
        <label className="question-label">What kind of work do you prefer? (Optional)</label>
        <p className="question-subtext" style={{ marginBottom: '1rem' }}>
          Select any work environment traits that describe how you like to operate.
        </p>
        <div className="work-pref-grid" role="group" aria-label="Work preferences">
          {question.workPreferences.map(({ label, description }) => (
            <OptionCard
              key={label}
              label={label}
              description={description}
              variant="workPref"
              selected={formData.workPreferences?.includes(label)}
              onSelect={() => toggleOption('workPreferences', label)}
            />
          ))}
        </div>
      </div>
    </div>
  );
};

export default StrengthsStep;
