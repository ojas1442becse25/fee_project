import { useDispatch, useSelector } from 'react-redux';
import {
  ASSESSMENT_TOTAL_STEPS,
  clampAssessmentStep,
  createAssessmentForm,
  getFirstIncompleteStep,
} from '../services/assessmentService';
import {
  draftFormPatched,
  draftOptionToggled,
  draftStepChanged,
  selectDraft,
  selectUser,
} from '../store/appSlice';

export default function useCareerAssessment() {
  const dispatch = useDispatch();
  const draft = useSelector(selectDraft);
  const user = useSelector(selectUser);

  const formData = {
    ...createAssessmentForm(user?.name ?? ''),
    ...(draft?.form ?? {}),
  };

  const firstIncompleteStep = getFirstIncompleteStep(formData);
  const currentStep = clampAssessmentStep(draft?.step, firstIncompleteStep);
  const canContinue = currentStep < firstIncompleteStep
    || (currentStep === ASSESSMENT_TOTAL_STEPS && firstIncompleteStep === ASSESSMENT_TOTAL_STEPS);

  // Reducer-based updates always read the latest draft, so rapid clicks or
  // batched events can never overwrite a selection with stale render state.
  const updateForm = (changes) => dispatch(draftFormPatched(changes));
  const toggleOption = (field, value) => dispatch(draftOptionToggled({ field, value }));

  return {
    currentStep,
    formData,
    totalSteps: ASSESSMENT_TOTAL_STEPS,
    updateForm,
    toggleOption,
    selectOption: (field, value) => dispatch(draftFormPatched({ [field]: value })),
    canContinue,
    goNext: () => {
      if (canContinue && currentStep < ASSESSMENT_TOTAL_STEPS) {
        dispatch(draftStepChanged(currentStep + 1));
      }
    },
    goBack: () => {
      if (currentStep > 1) dispatch(draftStepChanged(currentStep - 1));
    },
  };
}
