import { selectAssessmentComplete, selectDemo, selectProfile } from './appSlice';

const sampleProfile = {
  name: 'Aarav',
  education: '12th',
  stream: 'PCM',
  marks: 88,
  interests: ['Technology', 'Artificial Intelligence', 'Data Analysis', 'Mathematics'],
  skills: ['Programming', 'Problem Solving', 'Analytical Thinking', 'Mathematics'],
  priorities: ['High Salary', 'Innovation', 'Growth Opportunities'],
  workPreferences: ['Building Things', 'Solving Complex Problems', 'Working With Technology', 'Working With Data'],
  careerGoal: 'Technology',
  entranceExam: 'JEE',
};

export const selectResultsProfile = (state) => {
  if (selectAssessmentComplete(state)) return selectProfile(state);
  return selectDemo(state) ? sampleProfile : null;
};
