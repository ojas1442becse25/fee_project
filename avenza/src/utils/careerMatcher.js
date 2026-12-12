import { listCareers } from '../services/careerService.js';

// ------------------------------------------------------------------
// Career matching engine
//
// Every career is scored against the user's profile with a fixed-weight
// system that always adds up to 100, so a match percentage is realistic
// and comparable across careers:
//
//   Academic Stream    25  (is the user's stream recommended?)
//   Interests          25  (share of the career's interest set selected)
//   Strengths/Skills   25  (share of the career's required skills selected)
//   Goal & Preferences 15  (career goal + priorities + work style + exam)
//   Marks / Academics  10  (does the profile meet the career minimum?)
//                       ------
//   Total             100
//
// The same weights also drive a personalized "why" - every reason is
// generated from the user's actual selections, never a generic phrase.
// The engine is deterministic: identical profiles always produce the same
// ranking, with alphabetical titles as the final tie-break.
// ------------------------------------------------------------------

const WEIGHT = {
  stream: 25,
  interests: 25,
  skills: 25,
  goal: 15,
  marks: 10
};

// Sub-weights inside the 15-point goal factor.
const GOAL_POINTS = {
  category: 9,
  priorities: 3,
  workPreferences: 2,
  exam: 1
};

const EARLY_STAGE_LEVELS = ['10th', '11th'];

const safeArray = (value) => (Array.isArray(value) ? value : []);
const normalize = (value) => String(value ?? '').trim().toLowerCase();

// Joins a list naturally: "X", "X and Y", "X, Y and Z".
const listWords = (arr) => {
  if (!arr.length) return '';
  if (arr.length <= 1) return arr[0] || '';
  if (arr.length === 2) return `${arr[0]} and ${arr[1]}`;
  return `${arr.slice(0, -1).join(', ')}, and ${arr[arr.length - 1]}`;
};

// Interest labels that also exist as strengths in the assessment.
const DUAL_LABELS = new Set(['Problem Solving', 'Mathematics', 'Research', 'Communication']);

// Cross-matching rules so closely related selections still count.
const INTEREST_ALIASES = {
  Coding: { interests: ['Technology', 'Artificial Intelligence', 'Gaming'], skills: ['Programming'] },
  'Problem Solving': { interests: ['Mathematics', 'Data Analysis', 'Technology'], skills: ['Problem Solving', 'Analytical Thinking'] },
  Research: { interests: ['Biology', 'Medicine', 'Data Analysis'], skills: ['Research', 'Analytical Thinking'] },
  Management: { interests: ['Business', 'Finance'], skills: ['Leadership'] },
  Design: { interests: ['Creative Arts'], skills: ['Creativity'] },
  'Creative Arts': { interests: ['Design', 'Gaming'], skills: ['Creativity'] },
  'Data Analysis': { interests: ['Mathematics', 'Artificial Intelligence', 'Finance'], skills: ['Analytical Thinking', 'Mathematics'] },
  Medicine: { interests: ['Biology'], skills: ['Research'] },
  Finance: { interests: ['Business', 'Mathematics'], skills: ['Mathematics', 'Analytical Thinking'] }
};

const SKILL_ALIASES = {
  Empathy: { skills: ['Communication', 'Teamwork'], interests: [] },
  Teamwork: { skills: ['Communication', 'Leadership'], interests: [] },
  Communication: { skills: ['Teamwork'], interests: ['Communication'] },
  Leadership: { skills: ['Teamwork'], interests: ['Business', 'Government Services'] },
  Creativity: { skills: [], interests: ['Design', 'Creative Arts', 'Gaming'] },
  Programming: { skills: [], interests: ['Technology', 'Artificial Intelligence', 'Gaming'] },
  Research: { skills: ['Analytical Thinking'], interests: ['Research', 'Biology'] },
  Mathematics: { skills: ['Analytical Thinking'], interests: ['Mathematics', 'Data Analysis'] }
};

const isInterestMatched = (careerInterest, userInterests, userSkills) => {
  if (userInterests.includes(careerInterest)) return true;
  if (DUAL_LABELS.has(careerInterest) && userSkills.includes(careerInterest)) return true;

  const alias = INTEREST_ALIASES[careerInterest];
  if (!alias) return false;
  return alias.interests.some((item) => userInterests.includes(item))
    || alias.skills.some((item) => userSkills.includes(item));
};

const isSkillMatched = (careerSkill, userSkills, userInterests) => {
  if (userSkills.includes(careerSkill)) return true;

  const alias = SKILL_ALIASES[careerSkill];
  if (!alias) return false;
  return alias.skills.some((item) => userSkills.includes(item))
    || alias.interests.some((item) => userInterests.includes(item));
};

// Lower bound of the illustrative salary band, in lakhs (e.g. "₹8L - ₹25L+" -> 8).
const salaryFloor = (salary) => {
  const match = String(salary ?? '').match(/(\d+(?:\.\d+)?)/);
  return match ? Number(match[1]) : 0;
};

const hasAnyInterest = (career, values) =>
  values.some((value) => safeArray(career.interests).includes(value));

const PRIORITY_CHECKS = {
  'High Salary': (career) => salaryFloor(career.salary) >= 10 || ['High', 'Very High'].includes(career.growth),
  'Work-Life Balance': (career) => career.difficulty !== 'Very High' && career.difficulty !== 'Extremely High',
  'Job Security': (career) => ['Government', 'Government Services', 'Medical', 'Technology', 'Business'].includes(career.category),
  Creativity: (career) => career.category === 'Creative' || hasAnyInterest(career, ['Design', 'Creative Arts', 'Gaming']),
  'Growth Opportunities': (career) => ['High', 'Very High'].includes(career.growth),
  'Helping People': (career) => ['Medical', 'Government Services'].includes(career.category)
    || hasAnyInterest(career, ['Medicine', 'Biology', 'Communication']),
  Innovation: (career) => ['Technology', 'Research'].includes(career.category)
    || hasAnyInterest(career, ['Artificial Intelligence', 'Data Analysis', 'Cyber Security']),
  'Global Opportunities': (career) => ['Technology', 'Business', 'Research'].includes(career.category)
};

const WORK_PREFERENCE_CHECKS = {
  'Building Things': (career) => ['Technology', 'Creative'].includes(career.category)
    || safeArray(career.requiredSkills).includes('Programming'),
  'Solving Complex Problems': (career) => ['Technology', 'Research'].includes(career.category)
    || safeArray(career.requiredSkills).some((skill) => ['Problem Solving', 'Analytical Thinking', 'Mathematics'].includes(skill)),
  'Helping People': (career) => ['Medical', 'Government Services'].includes(career.category),
  'Creating Content': (career) => career.category === 'Creative'
    || hasAnyInterest(career, ['Design', 'Creative Arts', 'Communication']),
  'Working With Technology': (career) => career.category === 'Technology'
    || hasAnyInterest(career, ['Technology', 'Artificial Intelligence', 'Cyber Security', 'Data Analysis']),
  'Leading Teams': (career) => ['Business', 'Government', 'Government Services'].includes(career.category)
    || safeArray(career.requiredSkills).some((skill) => ['Leadership', 'Communication'].includes(skill)),
  'Researching & Discovering': (career) => career.category === 'Research'
    || safeArray(career.requiredSkills).includes('Research')
    || hasAnyInterest(career, ['Research', 'Biology']),
  'Working With Data': (career) => hasAnyInterest(career, ['Data Analysis', 'Mathematics'])
    || safeArray(career.requiredSkills).some((skill) => ['Mathematics', 'Analytical Thinking'].includes(skill))
};

const EXAM_CATEGORIES = {
  JEE: ['Technology'],
  NEET: ['Medical', 'Research'],
  CUET: ['Business', 'Government', 'Government Services', 'Creative', 'Research']
};

function matchExam(career, entranceExam) {
  if (!entranceExam || entranceExam === 'No Specific Exam' || entranceExam === 'Other') {
    return { points: 0.5, matched: false, neutral: true };
  }

  const categories = EXAM_CATEGORIES[entranceExam] ?? [];
  const categoryMatch = categories.includes(career.category);
  const recommendedStreams = safeArray(career.recommendedStreams);
  const streamMatch = (entranceExam === 'JEE' && recommendedStreams.includes('PCM'))
    || (entranceExam === 'NEET' && recommendedStreams.includes('PCB'));

  return { points: categoryMatch || streamMatch ? GOAL_POINTS.exam : 0, matched: categoryMatch || streamMatch, neutral: false };
}

// Builds the single short headline reason shown at the top of a card.
const buildPersonalReason = (matchedInterests, matchedSkills, streamMatch, stream, matchedPriorities = []) => {
  if (matchedInterests.length && matchedSkills.length) {
    return `Your interest in ${listWords(matchedInterests)} and strength in ${listWords(matchedSkills)} strongly align with this career.`;
  }
  if (matchedInterests.length) {
    return `Your interest in ${listWords(matchedInterests)} is a strong driver for this career field.`;
  }
  if (matchedSkills.length) {
    return `Your strength in ${listWords(matchedSkills)} is central to what this career demands.`;
  }
  if (streamMatch) {
    return `Your ${stream} academic background is the ideal foundation for this career path.`;
  }
  if (matchedPriorities.length) {
    return `This pathway lines up with your priority in ${listWords(matchedPriorities)}.`;
  }
  return 'Review the roadmap and required skills to see if this field interests you.';
};

export const calculateMatches = (userProfile = {}, limit = 3) => {
  if (!userProfile || typeof userProfile !== 'object') return [];

  const careers = safeArray(listCareers()).filter(
    (career) => career && typeof career === 'object' && typeof career.id === 'string'
  );
  if (!careers.length) return [];

  const {
    stream = '',
    marks,
    interests: rawInterests,
    skills: rawSkills,
    priorities: rawPriorities,
    workPreferences: rawWorkPreferences,
    careerGoal = '',
    entranceExam = '',
    education = '',
    class: educationClass = ''
  } = userProfile;

  const interests = safeArray(rawInterests);
  const skills = safeArray(rawSkills);
  const priorities = safeArray(rawPriorities);
  const workPreferences = safeArray(rawWorkPreferences);
  const parsedMarks = Number(marks) || 0;
  const educationLevel = education || educationClass;
  const earlyStage = EARLY_STAGE_LEVELS.includes(educationLevel);

  const scoredCareers = careers.map((career) => {
    const careerInterests = safeArray(career.interests);
    const careerSkills = safeArray(career.requiredSkills);
    const recommendedStreams = safeArray(career.recommendedStreams);
    const minimumMarks = Number(career.minimumMarks) || 0;

    const details = { stream: 0, interests: 0, skills: 0, goal: 0, marks: 0 };

    // 1. Academic stream (max 25)
    const streamMatch = Boolean(stream) && recommendedStreams.includes(stream);
    details.stream = streamMatch ? WEIGHT.stream : 0;

    // 2. Interests (max 25) - proportion of the career's interest set matched
    const matchedInterests = careerInterests.filter((interest) =>
      isInterestMatched(interest, interests, skills)
    );
    details.interests = careerInterests.length
      ? Math.round((matchedInterests.length / careerInterests.length) * WEIGHT.interests)
      : 0;

    // 3. Strengths / skills (max 25)
    const matchedSkills = careerSkills.filter((skill) =>
      isSkillMatched(skill, skills, interests)
    );
    details.skills = careerSkills.length
      ? Math.round((matchedSkills.length / careerSkills.length) * WEIGHT.skills)
      : 0;

    // 4. Goal & preferences (max 15) - category + priorities + work style + exam
    let categoryPoints = 1;
    let goalMatch = false;
    if (careerGoal && careerGoal !== 'Not Sure') {
      const goalKey = normalize(careerGoal);
      const categoryKey = normalize(career.category);
      if (categoryKey === goalKey) {
        categoryPoints = GOAL_POINTS.category;
        goalMatch = true;
      } else if (categoryKey.includes(goalKey) || goalKey.includes(categoryKey)) {
        categoryPoints = Math.round(GOAL_POINTS.category * 0.7);
        goalMatch = true;
      }
    } else {
      categoryPoints = 5; // neutral when no specific goal is chosen
    }

    const matchedPriorities = priorities.filter((priority) => PRIORITY_CHECKS[priority]?.(career));
    const priorityPoints = priorities.length
      ? (matchedPriorities.length / priorities.length) * GOAL_POINTS.priorities
      : GOAL_POINTS.priorities / 2;

    const matchedWorkPreferences = workPreferences.filter((preference) => WORK_PREFERENCE_CHECKS[preference]?.(career));
    const workPoints = workPreferences.length
      ? (matchedWorkPreferences.length / workPreferences.length) * GOAL_POINTS.workPreferences
      : GOAL_POINTS.workPreferences / 2;

    const exam = matchExam(career, entranceExam);

    details.goal = Math.max(
      0,
      Math.min(
        WEIGHT.goal,
        Math.round(categoryPoints + priorityPoints + workPoints + exam.points)
      )
    );

    // 5. Academic performance (max 10) - meeting or exceeding minimum marks.
    // Class 10/11 marks are an early-stage indicator, so a small allowance is
    // applied instead of penalising students who have not finished school.
    const effectiveMarks = Math.min(100, parsedMarks + (earlyStage ? 5 : 0));
    let marksShortfall = 0;
    if (effectiveMarks >= minimumMarks) {
      details.marks = WEIGHT.marks;
    } else {
      marksShortfall = Math.max(0, minimumMarks - effectiveMarks);
      details.marks = marksShortfall <= 10 ? Math.max(0, WEIGHT.marks - marksShortfall) : 0;
    }

    const matchScore = Math.min(
      100,
      Math.max(0, Math.round(details.stream + details.interests + details.skills + details.goal + details.marks))
    );

    // Personalized explanations (generated from real user selections)
    const matchReasons = [];
    if (matchedInterests.length) {
      matchReasons.push(`Your interest in ${listWords(matchedInterests)} drives this field.`);
    }
    if (matchedSkills.length) {
      matchReasons.push(`Your strength in ${listWords(matchedSkills)} is exactly what ${career.title} needs.`);
    }
    if (streamMatch) {
      matchReasons.push(`Your ${stream} stream is the recommended academic route.`);
    }
    if (goalMatch) {
      matchReasons.push(`A ${careerGoal} career goal fits this ${career.category} role.`);
    }
    if (matchedPriorities.length) {
      matchReasons.push(`Your priority in ${listWords(matchedPriorities)} aligns with this pathway.`);
    }
    if (matchedWorkPreferences.length) {
      matchReasons.push(`Your preference for ${listWords(matchedWorkPreferences)} matches how this work is done.`);
    }
    if (exam.matched) {
      matchReasons.push(`Your ${entranceExam} preparation is relevant to this pathway.`);
    }
    if (details.marks === WEIGHT.marks) {
      matchReasons.push(
        earlyStage
          ? `Your ${educationLevel} marks (with an early-stage allowance) clear the ${minimumMarks}% benchmark.`
          : `Your academics clear the ${minimumMarks}% requirement.`
      );
    } else if (details.marks > 0) {
      matchReasons.push(`You are ${marksShortfall} percentage point${marksShortfall === 1 ? '' : 's'} from the ${minimumMarks}% academic benchmark.`);
    }

    return {
      ...career,
      matchScore,
      matchDetails: details,
      matchReasons,
      personalReason: buildPersonalReason(matchedInterests, matchedSkills, streamMatch, stream, matchedPriorities)
    };
  });

  scoredCareers.sort((a, b) =>
    b.matchScore - a.matchScore
    || b.matchDetails.goal - a.matchDetails.goal
    || a.title.localeCompare(b.title)
  );

  const take = Number(limit);
  return Number.isFinite(take) && take > 0 ? scoredCareers.slice(0, take) : scoredCareers;
};
