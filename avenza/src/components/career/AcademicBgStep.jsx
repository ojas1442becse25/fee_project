import OptionCard from '../ui/OptionCard';
import { assessmentQuestions } from '../../data/assessmentQuestions';
import { AlertCircle, Plus, Minus } from 'lucide-react';
import { getMarksError } from '../../utils/marks';

const PRESET_MARKS = [65, 75, 85, 95];

const AcademicBgStep = ({ formData, updateForm, selectOption }) => {
  const streams = assessmentQuestions.find((q) => q.id === 'academic').streams;
  const currentMarks = String(formData.marks ?? '');
  const marksError = getMarksError(currentMarks);

  const applyMarks = (val) => updateForm({ marks: String(val) });

  const handleStepMarks = (delta) => {
    const currentNum = currentMarks === '' ? 75 : Number(currentMarks);
    const nextVal = Math.max(0, Math.min(100, currentNum + delta));
    applyMarks(nextVal);
  };

  return (
    <div className="question-section">
      <h2 className="question-heading">Academic background</h2>
      <p className="question-subtext">Your academic stream and recent percentage help match prerequisite pathways.</p>

      <div className="question-group">
        <label className="question-label">
          Which stream best describes you? <span className="required-mark">*</span>
        </label>
        <div className="selection-cards" role="group" aria-label="Academic stream">
          {streams.map((stream) => (
            <OptionCard
              key={stream}
              label={stream}
              variant="selection"
              selected={formData.stream === stream}
              onSelect={() => selectOption('stream', stream)}
            />
          ))}
        </div>
        {!formData.stream && (
          <p className="step-helper-msg">
            Select your academic stream to unlock prerequisite matching.
          </p>
        )}
      </div>

      <div className="question-group">
        <div className="marks-header-row">
          <label htmlFor="academic-marks-input" className="question-label" style={{ marginBottom: 0 }}>
            How were your recent academics? (0–100%) <span className="required-mark">*</span>
          </label>
          <div className="preset-pills-group">
            {PRESET_MARKS.map((preset) => (
              <button
                key={preset}
                type="button"
                className={`preset-pill ${Number(currentMarks) === preset ? 'active' : ''}`}
                aria-pressed={Number(currentMarks) === preset}
                onClick={() => applyMarks(preset)}
              >
                {preset}%
              </button>
            ))}
          </div>
        </div>

        <div className="slider-container">
          <input
            id="academic-marks-slider"
            type="range"
            min="0"
            max="100"
            value={Number(currentMarks) || 0}
            onChange={(e) => applyMarks(e.target.value)}
            className="marks-slider"
            aria-label="Academic marks percentage slider"
          />
          <div className="slider-value-display">
            <button
              type="button"
              className="stepper-btn"
              onClick={() => handleStepMarks(-5)}
              aria-label="Decrease marks by 5%"
            >
              <Minus size={14} />
            </button>
            <input
              id="academic-marks-input"
              type="number"
              step="any"
              value={currentMarks}
              onChange={(e) => applyMarks(e.target.value)}
              className={`marks-input ${marksError ? 'has-error' : ''}`}
              min="0"
              max="100"
              aria-label="Academic marks percentage input"
              aria-invalid={Boolean(marksError)}
              aria-describedby={marksError ? 'marks-error-msg' : undefined}
            />
            <span className="percentage-symbol">%</span>
            <button
              type="button"
              className="stepper-btn"
              onClick={() => handleStepMarks(5)}
              aria-label="Increase marks by 5%"
            >
              <Plus size={14} />
            </button>
          </div>
        </div>

        {marksError ? (
          <p id="marks-error-msg" className="step-error-msg" role="alert">
            <AlertCircle size={14} />
            <span>{marksError}</span>
          </p>
        ) : (
          <p className="step-helper-msg">
            Used to check eligibility benchmarks across Engineering, Medicine, Law, and Business careers.
          </p>
        )}
      </div>
    </div>
  );
};

export default AcademicBgStep;
