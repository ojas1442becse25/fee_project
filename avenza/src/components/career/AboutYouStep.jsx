import { useEffect, useRef, useState } from 'react';
import OptionCard from '../ui/OptionCard';
import { assessmentQuestions } from '../../data/assessmentQuestions';

const AboutYouStep = ({ formData, updateForm, selectOption }) => {
  const nameInputRef = useRef(null);
  const [nameTouched, setNameTouched] = useState(false);
  const educationLevels = assessmentQuestions.find((q) => q.id === 'about-you').educationLevels;

  const isNameEmpty = !formData.name || formData.name.trim().length === 0;
  const nameError = nameTouched && isNameEmpty;
  const isClassSelected = Boolean(formData.class);

  useEffect(() => {
    nameInputRef.current?.focus({ preventScroll: true });
  }, []);

  return (
    <div className="question-section">
      <h2 className="question-heading">Let&apos;s start with you</h2>
      <p className="question-subtext">Personalize your results report and select your current stage of study.</p>

      <div className="question-group">
        <label htmlFor="student-name" className="question-label">
          What should we call you? <span className="required-mark">*</span>
        </label>
        <input
          id="student-name"
          ref={nameInputRef}
          type="text"
          maxLength={60}
          placeholder="Enter your name or nickname"
          value={formData.name || ''}
          onChange={(e) => updateForm({ name: e.target.value })}
          onBlur={() => setNameTouched(true)}
          className={`text-input-large ${nameError ? 'input-pending' : ''}`}
          aria-required="true"
          aria-invalid={nameError}
          aria-describedby="name-helper"
        />
        <p id="name-helper" className={nameError ? 'step-error-msg' : 'step-helper-msg'} aria-live="polite">
          {nameError ? 'Enter a name or nickname to continue.' : 'A nickname is completely fine.'}
        </p>
      </div>

      <div className="question-group">
        <label className="question-label">
          Where are you currently in your education? <span className="required-mark">*</span>
        </label>
        <div className="selection-cards" role="group" aria-label="Education level">
          {educationLevels.map((level) => (
            <OptionCard
              key={level}
              label={level}
              variant="selection"
              selected={formData.class === level}
              onSelect={() => selectOption('class', level)}
            />
          ))}
        </div>
        {!isClassSelected && (
          <p className="step-helper-msg">
            Choose your current education level to tailor roadmap stages.
          </p>
        )}
      </div>
    </div>
  );
};

export default AboutYouStep;
