import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import FormStep from '../../components/career/FormStep';
import AboutYouStep from '../../components/career/AboutYouStep';
import AcademicBgStep from '../../components/career/AcademicBgStep';
import InterestsStepNew from '../../components/career/InterestsStepNew';
import StrengthsStep from '../../components/career/StrengthsStep';
import GoalsStepNew from '../../components/career/GoalsStepNew';
import ProfileSummary from '../../components/career/ProfileSummary';
import useCareerAssessment from '../../hooks/useCareerAssessment';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import { buildAssessmentProfile, isAssessmentComplete } from '../../services/assessmentService';
import { useDispatch } from 'react-redux';
import { submitAssessment } from '../../store/appSlice';
import './CareerDiscovery.css';

const CareerDiscovery = () => {
  useDocumentTitle('Career Discovery | Avenza');
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const reduceMotion = useReducedMotion();

  const {
    currentStep,
    formData,
    totalSteps,
    updateForm,
    toggleOption,
    selectOption,
    canContinue,
    goNext,
    goBack,
  } = useCareerAssessment();

  const stepTopRef = useRef(null);
  const previousStep = useRef(currentStep);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  useEffect(() => {
    if (previousStep.current !== currentStep) {
      previousStep.current = currentStep;
      stepTopRef.current?.scrollIntoView({
        behavior: reduceMotion ? 'instant' : 'smooth',
        block: 'start',
      });
      stepTopRef.current?.focus({ preventScroll: true });
    }
  }, [currentStep, reduceMotion]);

  const handleSubmit = async () => {
    if (currentStep !== totalSteps || !isAssessmentComplete(formData) || submitting) return;
    setSubmitting(true);
    setSubmitError('');
    try {
      await dispatch(submitAssessment(buildAssessmentProfile(formData)));
      navigate('/career-recommendations');
    } catch (error) {
      setSubmitError(error.message || 'Your assessment could not be saved. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const renderStep = () => {
    switch (currentStep) {
      case 1:
        return <AboutYouStep formData={formData} updateForm={updateForm} selectOption={selectOption} />;
      case 2:
        return <AcademicBgStep formData={formData} updateForm={updateForm} selectOption={selectOption} />;
      case 3:
        return <InterestsStepNew formData={formData} toggleOption={toggleOption} />;
      case 4:
        return <StrengthsStep formData={formData} toggleOption={toggleOption} />;
      case 5:
        return <GoalsStepNew formData={formData} toggleOption={toggleOption} selectOption={selectOption} />;
      case 6:
        return <ProfileSummary formData={formData} onSubmit={handleSubmit} submitting={submitting} />;
      default:
        return null;
    }
  };

  return (
    <div className="career-rec-page page-backdrop">
      <div className="page-grid-overlay" aria-hidden="true" />

      <div className="container-narrow discovery-shell" ref={stepTopRef} tabIndex={-1}>
        <motion.header
          className="discovery-header"
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
        >
          <span className="section-kicker">Guided Assessment · Draft Auto-Saved</span>
          <h1>Career Discovery</h1>
          <p>
            Answer six focused steps about your education, interests, strengths, and career direction.
            Signed-in submissions save to your account history; guests get an instant scored preview.
          </p>
        </motion.header>

        {submitError && (
          <p className="assessment-submit-error" role="alert">{submitError}</p>
        )}

        <FormStep
          step={currentStep}
          totalSteps={totalSteps}
          onNext={goNext}
          onBack={goBack}
          canGoBack={currentStep > 1}
          canContinue={canContinue}
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={currentStep}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            >
              {renderStep()}
            </motion.div>
          </AnimatePresence>
        </FormStep>
      </div>
    </div>
  );
};

export default CareerDiscovery;
