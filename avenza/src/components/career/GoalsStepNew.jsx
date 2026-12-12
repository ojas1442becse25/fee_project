import OptionCard from '../ui/OptionCard';
import { assessmentQuestions } from '../../data/assessmentQuestions';
import { Sparkles, AlertCircle } from 'lucide-react';

const GoalsStepNew = ({ formData, toggleOption, selectOption }) => {
  const question = assessmentQuestions.find((q) => q.id === 'goals');
  const selectedPrioritiesCount = formData.priorities?.length || 0;

  return (
    <div className="question-section">
      <div className="step-heading-with-counter">
        <h2 className="question-heading">What matters most to you?</h2>
        <span className={`selection-counter-pill ${selectedPrioritiesCount > 0 ? 'valid' : 'pending'}`}>
          <Sparkles size={13} />
          <span>{selectedPrioritiesCount} priorities marked</span>
        </span>
      </div>
      <p className="question-subtext">Choose at least one career priority.</p>

      <div className="priority-grid-pro" role="group" aria-label="Career priorities">
        {question.priorities.map(({ label, description, icon }) => (
          <OptionCard
            key={label}
            label={label}
            description={description}
            icon={icon}
            variant="priority"
            selected={formData.priorities?.includes(label)}
            onSelect={() => toggleOption('priorities', label)}
          />
        ))}
      </div>

      <div className="question-group" style={{ marginTop: '2.25rem' }}>
        <label className="question-label">
          Which career field interests you most? <span className="required-mark">*</span>
        </label>
        <div className="goal-options-compact" role="group" aria-label="Target career field">
          {question.careerGoals.map((goal) => (
            <OptionCard
              key={goal}
              label={goal}
              variant="compact"
              selected={formData.careerGoal === goal}
              onSelect={() => selectOption('careerGoal', goal)}
            />
          ))}
        </div>
        {!formData.careerGoal && (
          <p className="step-error-msg">
            <AlertCircle size={13} />
            <span>Select a target career field (choose &ldquo;Not Sure&rdquo; if undecided).</span>
          </p>
        )}
      </div>

      <div className="question-group">
        <label className="question-label">
          Are you preparing for any entrance exam? <span className="required-mark">*</span>
        </label>
        <div className="exam-options-compact" role="group" aria-label="Entrance exams">
          {question.exams.map((exam) => (
            <OptionCard
              key={exam}
              label={exam}
              variant="compact"
              selected={formData.entranceExam === exam}
              onSelect={() => selectOption('entranceExam', exam)}
            />
          ))}
        </div>
        {!formData.entranceExam && (
          <p className="step-error-msg">
            <AlertCircle size={13} />
            <span>Select an entrance exam (choose &ldquo;No Specific Exam&rdquo; if none).</span>
          </p>
        )}
      </div>
    </div>
  );
};

export default GoalsStepNew;
