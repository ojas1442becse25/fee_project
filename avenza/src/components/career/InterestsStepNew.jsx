import OptionCard from '../ui/OptionCard';
import { assessmentQuestions } from '../../data/assessmentQuestions';
import { Sparkles, AlertCircle } from 'lucide-react';

const InterestsStepNew = ({ formData, toggleOption }) => {
  const { options } = assessmentQuestions.find((q) => q.id === 'interests');
  const selectedCount = formData.interests?.length || 0;

  return (
    <div className="question-section">
      <div className="step-heading-with-counter">
        <h2 className="question-heading">What interests you?</h2>
        <span className={`selection-counter-pill ${selectedCount > 0 ? 'valid' : 'pending'}`}>
          {selectedCount > 0 ? (
            <>
              <Sparkles size={13} />
              <span>{selectedCount} selected</span>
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
        Select all domains that genuinely excite you. Choose at least one to continue.
      </p>

      <div className="interest-grid-pro" role="group" aria-label="Interests selection">
        {options.map(({ label, description, icon }) => (
          <OptionCard
            key={label}
            label={label}
            description={description}
            icon={icon}
            variant="interest"
            selected={formData.interests?.includes(label)}
            onSelect={() => toggleOption('interests', label)}
          />
        ))}
      </div>
    </div>
  );
};

export default InterestsStepNew;
