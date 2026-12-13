// ---------------------------------------------------------------------
// Deterministic 100-point AVENZA recommendation engine (server edition).
// Weights are identical to the audited frontend engine:
//   stream 25, interests 25, skills 25, goal & preferences 15, marks 10.
// The engine only reads normalised career data; identical profiles always
// produce the same ranking (title is the final tie-break).
// ---------------------------------------------------------------------

const WEIGHT = { stream: 25, interests: 25, skills: 25, goal: 15, marks: 10 };
const GOAL_POINTS = { category: 9, priorities: 3, workPreferences: 2, exam: 1 };
const EARLY_STAGE_LEVELS = ['10th', '11th'];

const safeArray = (value) => (Array.isArray(value) ? value : []);
const normalize = (value) => String(value ?? '').trim().toLowerCase();

const listWords = (items) => {
  if (!items.length) return '';
  if (items.length === 1) return items[0];
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(', ')}, and ${items[items.length - 1]}`;
};

const DUAL_LABELS = new Set(['Problem Solving', 'Mathematics', 'Research', 'Communication']);

const INTEREST_ALIASES = {
  Coding: { interests: ['Technology', 'Artificial Intelligence', 'Gaming'], skills: ['Programming'] },
  'Problem Solving': { interests: ['Mathematics', 'Data Analysis', 'Technology'], skills: ['Problem Solving', 'Analytical Thinking'] },
  Research: { interests: ['Biology', 'Medicine', 'Data Analysis'], skills: ['Research', 'Analytical Thinking'] },
  Management: { interests: ['Business', 'Finance'], skills: ['Leadership'] },
  Design: { interests: ['Creative Arts'], skills: ['Creativity'] },
  'Creative Arts': { interests: ['Design', 'Gaming'], skills: ['Creativity'] },
  'Data Analysis': { interests: ['Mathematics', 'Artificial Intelligence', 'Finance'], skills: ['Analytical Thinking', 'Mathematics'] },
  Medicine: { interests: ['Biology'], skills: ['Research'] },
  Finance: { interests: ['Business', 'Mathematics'], skills: ['Mathematics', 'Analytical Thinking'] },
};

const SKILL_ALIASES = {
  Empathy: { skills: ['Communication', 'Teamwork'], interests: [] },
  Teamwork: { skills: ['Communication', 'Leadership'], interests: [] },
  Communication: { skills: ['Teamwork'], interests: ['Communication'] },
  Leadership: { skills: ['Teamwork'], interests: ['Business', 'Government Services'] },
  Creativity: { skills: [], interests: ['Design', 'Creative Arts', 'Gaming'] },
  Programming: { skills: [], interests: ['Technology', 'Artificial Intelligence', 'Gaming'] },
  Research: { skills: ['Analytical Thinking'], interests: ['Biology'] },
  Mathematics: { skills: ['Analytical Thinking'], interests: ['Data Analysis', 'Mathematics'] },
};

const GOAL_GROUPS = {
  technology: ['technology', 'artificial intelligence', 'data science', 'cyber security', 'engineering'],
  medical: ['medical'],
  government: ['government services', 'law'],
  business: ['business', 'commerce'],
  creative: ['design', 'media', 'humanities'],
  research: ['humanities', 'psychology', 'education', 'medical'],
};

const EXAM_GROUPS = {
  JEE: ['technology', 'artificial intelligence', 'data science', 'cyber security', 'engineering'],
  'JEE Main': ['technology', 'artificial intelligence', 'data science', 'cyber security', 'engineering'],
  'JEE Advanced': ['technology', 'artificial intelligence', 'data science', 'cyber security', 'engineering'],
  NEET: ['medical'],
  'NEET UG': ['medical'],
  CUET: ['business', 'commerce', 'government services', 'law', 'design', 'media', 'humanities', 'psychology', 'education'],
  'CUET UG': ['business', 'commerce', 'government services', 'law', 'design', 'media', 'humanities', 'psychology', 'education'],
  CLAT: ['law', 'government services'],
  CAT: ['business', 'commerce'],
  GATE: ['engineering', 'technology', 'artificial intelligence', 'data science', 'cyber security'],
  UCEED: ['design'],
  'NID DAT': ['design'],
  NIFT: ['design'],
  NATA: ['design', 'engineering'],
  'UPSC CSE': ['government services', 'law', 'humanities'],
  NDA: ['government services'],
  CTET: ['education'],
  'CA Foundation': ['commerce', 'business'],
  'CS Executive': ['commerce', 'law'],
  'UGC NET': ['humanities', 'psychology', 'education', 'media', 'commerce'],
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

const hasAnyInterest = (career, values) =>
  values.some((value) => safeArray(career.interests).includes(value));

const PRIORITY_CHECKS = {
  'High Salary': (career) => Number(career.salaryMin) >= 10 || ['High', 'Very High'].includes(career.growth),
  'Work-Life Balance': (career) => career.difficulty !== 'High',
  'Job Security': (career) => ['Technology', 'Medical', 'Government Services', 'Business', 'Commerce'].includes(career.category),
  Creativity: (career) => ['Design', 'Media'].includes(career.category) || hasAnyInterest(career, ['Design', 'Creative Arts', 'Gaming']),
  'Growth Opportunities': (career) => ['High', 'Very High'].includes(career.growth),
  'Helping People': (career) => ['Medical', 'Government Services', 'Education', 'Humanities'].includes(career.category)
    || hasAnyInterest(career, ['Medicine', 'Biology']),
  Innovation: (career) => ['Technology', 'Artificial Intelligence', 'Data Science', 'Cyber Security', 'Engineering'].includes(career.category)
    || hasAnyInterest(career, ['Artificial Intelligence', 'Data Analysis', 'Cyber Security']),
  'Global Opportunities': (career) => ['Technology', 'Artificial Intelligence', 'Data Science', 'Cyber Security', 'Engineering', 'Business', 'Commerce'].includes(career.category),
};

const WORK_PREFERENCE_CHECKS = {
  'Building Things': (career) => ['Technology', 'Design', 'Engineering'].includes(career.category)
    || safeArray(career.requiredSkills).includes('Programming'),
  'Solving Complex Problems': (career) => ['Technology', 'Artificial Intelligence', 'Data Science', 'Cyber Security', 'Engineering', 'Medical'].includes(career.category)
    || safeArray(career.requiredSkills).some((skill) => ['Problem Solving', 'Analytical Thinking', 'Mathematics'].includes(skill)),
  'Helping People': (career) => ['Medical', 'Government Services', 'Education', 'Humanities'].includes(career.category),
  'Creating Content': (career) => ['Design', 'Media'].includes(career.category)
    || hasAnyInterest(career, ['Design', 'Creative Arts', 'Communication']),
  'Working With Technology': (career) => ['Technology', 'Artificial Intelligence', 'Data Science', 'Cyber Security', 'Engineering'].includes(career.category),
  'Leading Teams': (career) => ['Business', 'Commerce', 'Government Services'].includes(career.category)
    || safeArray(career.requiredSkills).some((skill) => ['Leadership', 'Communication'].includes(skill)),
  'Researching & Discovering': (career) => ['Humanities', 'Psychology', 'Education', 'Medical'].includes(career.category)
    || safeArray(career.requiredSkills).includes('Research'),
  'Working With Data': (career) => hasAnyInterest(career, ['Data Analysis', 'Mathematics'])
    || safeArray(career.requiredSkills).some((skill) => ['Mathematics', 'Analytical Thinking'].includes(skill)),
};

function matchExam(career, entranceExam) {
  if (!entranceExam || entranceExam === 'No Specific Exam' || entranceExam === 'Other') {
    return { points: 0.5, matched: false };
  }
  const categories = EXAM_GROUPS[entranceExam] ?? [];
  const categoryMatch = categories.includes(normalize(career.category));
  const streamMatch = (entranceExam === 'JEE' && career.recommendedStreams.includes('PCM'))
    || (entranceExam === 'NEET' && career.recommendedStreams.includes('PCB'));
  return { points: categoryMatch || streamMatch ? GOAL_POINTS.exam : 0, matched: categoryMatch || streamMatch };
}

function buildPersonalReason(matchedInterests, matchedSkills, streamMatch, stream, matchedPriorities) {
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
}

export function scoreBand(score) {
  if (score >= 85) return 'Excellent';
  if (score >= 70) return 'Strong';
  if (score >= 50) return 'Moderate';
  if (score >= 30) return 'Exploratory';
  return 'Low';
}

export function scoreCareers(profile = {}, careers = [], limit = 0) {
  const interests = safeArray(profile.interests);
  const skills = safeArray(profile.skills);
  const priorities = safeArray(profile.priorities);
  const workPreferences = safeArray(profile.workPreferences);
  const parsedMarks = Number(profile.marks) || 0;
  const stream = profile.stream ?? '';
  const education = profile.education || profile.class || '';
  const earlyStage = EARLY_STAGE_LEVELS.includes(education);
  const careerGoal = profile.careerGoal ?? '';

  const scored = careers.map((career) => {
    const careerInterests = safeArray(career.interests);
    const careerSkills = safeArray(career.requiredSkills);
    const recommendedStreams = safeArray(career.recommendedStreams);
    const minimumMarks = Number(career.minimumMarks) || 0;
    const details = { stream: 0, interests: 0, skills: 0, goal: 0, marks: 0 };

    const streamMatch = Boolean(stream) && recommendedStreams.includes(stream);
    details.stream = streamMatch ? WEIGHT.stream : 0;

    const matchedInterests = careerInterests.filter((interest) => isInterestMatched(interest, interests, skills));
    details.interests = careerInterests.length
      ? Math.round((matchedInterests.length / careerInterests.length) * WEIGHT.interests)
      : 0;

    const matchedSkills = careerSkills.filter((skill) => isSkillMatched(skill, skills, interests));
    details.skills = careerSkills.length
      ? Math.round((matchedSkills.length / careerSkills.length) * WEIGHT.skills)
      : 0;

    let categoryPoints = 5;
    let goalMatch = false;
    if (careerGoal && careerGoal !== 'Not Sure') {
      const goalKey = normalize(careerGoal);
      const careerCategory = normalize(career.category);
      const group = GOAL_GROUPS[goalKey] ?? [];
      if (group.includes(careerCategory) || careerCategory === goalKey) {
        categoryPoints = GOAL_POINTS.category;
        goalMatch = true;
      } else if (careerCategory.includes(goalKey) || goalKey.includes(careerCategory)) {
        categoryPoints = Math.round(GOAL_POINTS.category * 0.7);
        goalMatch = true;
      }
    }

    const matchedPriorities = priorities.filter((priority) => PRIORITY_CHECKS[priority]?.(career));
    const priorityPoints = priorities.length
      ? (matchedPriorities.length / priorities.length) * GOAL_POINTS.priorities
      : GOAL_POINTS.priorities / 2;

    const matchedWorkPreferences = workPreferences.filter((preference) => WORK_PREFERENCE_CHECKS[preference]?.(career));
    const workPoints = workPreferences.length
      ? (matchedWorkPreferences.length / workPreferences.length) * GOAL_POINTS.workPreferences
      : GOAL_POINTS.workPreferences / 2;

    const exam = matchExam(career, profile.entranceExam);

    details.goal = Math.max(0, Math.min(WEIGHT.goal, Math.round(
      categoryPoints + priorityPoints + workPoints + exam.points
    )));

    const effectiveMarks = Math.min(100, parsedMarks + (earlyStage ? 5 : 0));
    let marksShortfall = 0;
    if (effectiveMarks >= minimumMarks) {
      details.marks = WEIGHT.marks;
    } else {
      marksShortfall = Math.max(0, minimumMarks - effectiveMarks);
      details.marks = marksShortfall <= 10 ? Math.max(0, WEIGHT.marks - marksShortfall) : 0;
    }

    const matchScore = Math.min(100, Math.max(0, Math.round(
      details.stream + details.interests + details.skills + details.goal + details.marks
    )));

    const matchReasons = [];
    if (matchedInterests.length) matchReasons.push(`Your interest in ${listWords(matchedInterests)} drives this field.`);
    if (matchedSkills.length) matchReasons.push(`Your strength in ${listWords(matchedSkills)} is exactly what ${career.title} needs.`);
    if (streamMatch) matchReasons.push(`Your ${stream} stream is the recommended academic route.`);
    if (goalMatch) matchReasons.push(`A ${careerGoal} career goal fits this ${career.category} role.`);
    if (matchedPriorities.length) matchReasons.push(`Your priority in ${listWords(matchedPriorities)} aligns with this pathway.`);
    if (matchedWorkPreferences.length) matchReasons.push(`Your preference for ${listWords(matchedWorkPreferences)} matches how this work is done.`);
    if (exam.matched) matchReasons.push(`Your ${profile.entranceExam} preparation is relevant to this pathway.`);
    if (details.marks === WEIGHT.marks) {
      matchReasons.push(earlyStage
        ? `Your ${education} marks (with an early-stage allowance) clear the ${minimumMarks}% benchmark.`
        : `Your academics clear the ${minimumMarks}% requirement.`);
    } else if (details.marks > 0) {
      matchReasons.push(`You are ${marksShortfall} percentage point${marksShortfall === 1 ? '' : 's'} from the ${minimumMarks}% academic benchmark.`);
    }

    return {
      ...career,
      id: career.slug,
      salary: `₹${career.salaryMin}L – ₹${career.salaryMax}L`,
      matchScore,
      scoreBand: scoreBand(matchScore),
      matchDetails: details,
      matchReasons,
      personalReason: buildPersonalReason(matchedInterests, matchedSkills, streamMatch, stream, matchedPriorities),
    };
  });

  scored.sort((a, b) =>
    b.matchScore - a.matchScore
    || b.matchDetails.goal - a.matchDetails.goal
    || a.title.localeCompare(b.title)
  );

  const take = Number(limit);
  return Number.isFinite(take) && take > 0 ? scored.slice(0, take) : scored;
}

export function scoreMap(profile, careers) {
  return new Map(scoreCareers(profile, careers).map((career) => [career.slug, career]));
}
