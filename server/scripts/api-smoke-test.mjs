// ------------------------------------------------------------------
// AVENZA API smoke test
//
// Run with the Express server listening:
//   npm run test:api
// Optional overrides:
//   API_BASE=http://127.0.0.1:5000/api npm run test:api
//
// The script registers a temporary student, verifies every major
// resource, exercises admin CRUD with temporary records, then removes
// the temporary account (user-owned rows cascade) and any records it
// created through the API.
// ------------------------------------------------------------------
import 'dotenv/config';
import mysql from 'mysql2/promise';

const BASE = process.env.API_BASE ?? `http://127.0.0.1:${process.env.PORT ?? 5000}/api`;
const stamp = Date.now();
const TEMP_EMAIL = `smoke.student.${stamp}@avenza.test`;
const TEMP_PASSWORD = 'Smoke@12345';

const results = [];
let failures = 0;

function check(name, condition, detail = '') {
  const ok = Boolean(condition);
  results.push({ name, ok, detail });
  if (!ok) failures += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok || !detail ? '' : `  -> ${detail}`}`);
}

class ApiClient {
  constructor(label) {
    this.label = label;
    this.cookies = new Map();
  }

  cookieHeader() {
    return [...this.cookies.entries()].map(([key, value]) => `${key}=${value}`).join('; ');
  }

  async request(path, { method = 'GET', body, headers: extraHeaders } = {}) {
    const headers = { Accept: 'application/json', ...extraHeaders };
    const cookie = this.cookieHeader();
    if (cookie) headers.Cookie = cookie;
    if (body !== undefined) headers['Content-Type'] = 'application/json';

    const response = await fetch(`${BASE}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });

    const setCookies = response.headers.getSetCookie?.() ?? [];
    for (const entry of setCookies) {
      const [pair] = entry.split(';');
      const index = pair.indexOf('=');
      if (index > 0) this.cookies.set(pair.slice(0, index), pair.slice(index + 1));
    }

    const text = await response.text();
    let payload = null;
    if (text) {
      try {
        payload = JSON.parse(text);
      } catch {
        payload = text;
      }
    }
    return { status: response.status, headers: response.headers, payload };
  }
}

async function expectStatus(name, response, status) {
  check(name, response.status === status, `expected ${status}, received ${response.status}: ${JSON.stringify(response.payload)?.slice(0, 220)}`);
  return response.payload;
}

async function cleanupUser(email) {
  const host = process.env.DB_HOST ?? '127.0.0.1';
  const sslRaw = String(process.env.DB_SSL ?? '').trim().toLowerCase();
  const ssl = sslRaw === 'false' || sslRaw === '0'
    ? undefined
    : sslRaw === 'true' || sslRaw === '1'
      ? { rejectUnauthorized: true }
      : ['127.0.0.1', 'localhost', '::1'].includes(host.toLowerCase())
        ? { rejectUnauthorized: false }
        : undefined;
  const connection = await mysql.createConnection({
    host,
    port: Number(process.env.DB_PORT ?? 3306),
    user: process.env.DB_USER ?? 'root',
    password: process.env.DB_PASSWORD ?? '',
    database: process.env.DB_NAME ?? 'avenza_db',
    ssl,
    allowPublicKeyRetrieval: process.env.DB_ALLOW_PUBLIC_KEY_RETRIEVAL === 'true',
  });
  try {
    const [rows] = await connection.execute('SELECT user_id FROM users WHERE email = ?', [email]);
    if (rows.length) {
      await connection.execute('DELETE FROM users WHERE user_id = ?', [rows[0].user_id]);
    }
    return rows.length;
  } finally {
    await connection.end();
  }
}

async function main() {
  console.log(`AVENZA API smoke test against ${BASE}\n`);

  // ---------------------------------------------------------------
  // Public endpoints
  // ---------------------------------------------------------------
  const guest = new ApiClient('guest');
  const health = await guest.request('/health');
  check('GET /health reports ok', health.status === 200 && health.payload?.status === 'ok', JSON.stringify(health.payload));
  check('MySQL database is connected', health.payload?.database === (process.env.DB_NAME ?? 'avenza_db'), health.payload?.database);

  // CORS & Origin guard regression checks across localhost/preview/LAN dev origins
  for (const devOrigin of ['http://localhost:5173', 'http://localhost:4173', 'http://[::1]:5173', 'http://192.168.1.50:5173']) {
    const corsOk = await guest.request('/health', { headers: { Origin: devOrigin } });
    check(
      `CORS allows dev origin ${devOrigin}`,
      corsOk.status === 200 && corsOk.headers.get('access-control-allow-origin') === devOrigin,
      `status ${corsOk.status}`,
    );
  }
  const corsBlocked = await guest.request('/health', { headers: { Origin: 'https://untrusted.example' } });
  await expectStatus('CORS blocks untrusted external origins cleanly with 403', corsBlocked, 403);
  await expectStatus('Guest receives 401 on protected GET /profile', await guest.request('/profile'), 401);

  const careers = await guest.request('/careers?page=1&limit=9&sort=title');
  check('GET /careers returns a paginated catalogue', careers.status === 200 && careers.payload?.items?.length === 9, `status ${careers.status}`);
  check('Catalogue reports at least 60 seeded careers', Number(careers.payload?.total) >= 60, `total ${careers.payload?.total}`);

  const stats = await guest.request('/careers/stats');
  check('GET /careers/stats exposes live counts', stats.status === 200 && Number(stats.payload?.careerCount) >= 60 && Number(stats.payload?.roadmapStepCount) > 0, JSON.stringify(stats.payload));

  const meta = await guest.request('/careers/meta');
  check('GET /careers/meta returns categories and streams', meta.status === 200 && meta.payload?.categories?.length > 0 && meta.payload?.streams?.length > 0);

  const aiCareer = await guest.request('/careers/ai-engineer');
  check('GET /careers/:slug returns exams, courses and roadmap', aiCareer.status === 200 && aiCareer.payload?.exams?.length > 0 && aiCareer.payload?.courses?.length > 0 && aiCareer.payload?.roadmap?.steps?.length > 0, `status ${aiCareer.status}`);

  const compare = await guest.request('/careers/compare?slugs=ai-engineer,data-scientist');
  check('GET /careers/compare returns two aligned careers', compare.status === 200 && compare.payload?.items?.length === 2);

  const switching = await guest.request('/careers/switch', { method: 'POST', body: { currentSlug: 'software-engineer', targetSlug: 'data-scientist' } });
  check('POST /careers/switch returns transferable skills', switching.status === 200 && Array.isArray(switching.payload?.transferableSkills) && Array.isArray(switching.payload?.missingSkills), JSON.stringify(switching.payload)?.slice(0, 200));

  const skillSwitch = await guest.request('/careers/switch', {
    method: 'POST',
    body: { currentSkills: ['Python', 'SQL', 'Statistics'], targetSlug: 'data-scientist' },
  });
  check(
    'POST /careers/switch supports currentSkills mode with backupCareers',
    skillSwitch.status === 200
      && Array.isArray(skillSwitch.payload?.transferableSkills)
      && skillSwitch.payload.transferableSkills.length > 0
      && Array.isArray(skillSwitch.payload?.backupCareers),
    JSON.stringify(skillSwitch.payload)?.slice(0, 200),
  );

  const backup = await guest.request('/careers/software-engineer/backup?limit=4');
  check('GET /careers/:slug/backup returns overlapping careers', backup.status === 200 && Array.isArray(backup.payload?.items) && backup.payload.items.length > 0);

  const preview = await guest.request('/recommendations/preview', {
    method: 'POST',
    body: {
      name: 'Smoke Guest', education: '12th', stream: 'PCM', marks: 88,
      interests: ['Technology', 'Artificial Intelligence'], skills: ['Programming', 'Problem Solving'],
      priorities: ['High Salary'], workPreferences: ['Building Things'], careerGoal: 'Technology', entranceExam: 'JEE',
      limit: 6,
    },
  });
  check('POST /recommendations/preview scores careers for guests', preview.status === 200 && preview.payload?.results?.length === 6 && typeof preview.payload.results[0].matchScore === 'number');

  // 6 distinct student profile assessments (PCM, PCB, Commerce, Humanities, Creative, Uncertain)
  const personaSpecs = [
    {
      name: 'PCM tech persona',
      profile: {
        name: 'PCM Student', education: '12th', stream: 'PCM', marks: 90,
        interests: ['Technology', 'Artificial Intelligence', 'Mathematics'],
        skills: ['Programming', 'Problem Solving', 'Analytical Thinking'],
        priorities: ['Innovation', 'High Salary'], workPreferences: ['Building Things'],
        careerGoal: 'Technology', entranceExam: 'JEE', limit: 5,
      },
      expectedTopSlugs: ['ai-engineer', 'software-engineer', 'data-scientist', 'machine-learning-researcher', 'cloud-architect'],
    },
    {
      name: 'PCB medical persona',
      profile: {
        name: 'PCB Student', education: '12th', stream: 'PCB', marks: 91,
        interests: ['Medicine', 'Biology'],
        skills: ['Research', 'Problem Solving', 'Analytical Thinking'],
        priorities: ['Helping People', 'Job Security'], workPreferences: ['Helping People'],
        careerGoal: 'Medical', entranceExam: 'NEET', limit: 5,
      },
      expectedTopSlugs: ['doctor', 'pharmacist', 'biotechnologist', 'clinical-psychologist', 'surgeon', 'dentist'],
    },
    {
      name: 'Commerce finance persona',
      profile: {
        name: 'Commerce Student', education: '12th', stream: 'Commerce', marks: 87,
        interests: ['Finance', 'Business', 'Mathematics'],
        skills: ['Analytical Thinking', 'Mathematics', 'Leadership'],
        priorities: ['High Salary', 'Growth Opportunities'], workPreferences: ['Working With Data'],
        careerGoal: 'Business', entranceExam: 'CUET', limit: 5,
      },
      expectedTopSlugs: ['chartered-accountant', 'investment-banker', 'financial-analyst', 'actuary', 'business-analyst', 'management-consultant'],
    },
    {
      name: 'Humanities law/psychology persona',
      profile: {
        name: 'Arts Student', education: '12th', stream: 'Arts', marks: 85,
        interests: ['Law', 'Communication', 'Government Services'],
        skills: ['Communication', 'Leadership', 'Analytical Thinking'],
        priorities: ['Helping People', 'Job Security'], workPreferences: ['Helping People'],
        careerGoal: 'Government', entranceExam: 'CUET', limit: 5,
      },
      expectedTopSlugs: ['lawyer', 'corporate-lawyer', 'ias-officer', 'psychologist', 'clinical-psychologist', 'public-policy-analyst'],
    },
    {
      name: 'Creative design/media persona',
      profile: {
        name: 'Creative Student', education: '12th', stream: 'Arts', marks: 82,
        interests: ['Design', 'Creative Arts', 'Communication'],
        skills: ['Creativity', 'Communication'],
        priorities: ['Creativity', 'Work-Life Balance'], workPreferences: ['Creating Content'],
        careerGoal: 'Creative', entranceExam: 'No Specific Exam', limit: 5,
      },
      expectedTopSlugs: ['ui-ux-designer', 'graphic-designer', 'product-designer', 'architect', 'film-director', 'digital-marketer', 'journalist'],
    },
    {
      name: 'Uncertain direction persona',
      profile: {
        name: 'Uncertain Student', education: '11th', stream: 'Other', marks: 74,
        interests: ['Communication'],
        skills: ['Problem Solving'],
        priorities: ['Work-Life Balance'], workPreferences: ['Helping People'],
        careerGoal: 'Not Sure', entranceExam: 'No Specific Exam', limit: 5,
      },
      expectedTopSlugs: null,
    },
  ];
  for (const spec of personaSpecs) {
    const res = await guest.request('/recommendations/preview', { method: 'POST', body: spec.profile });
    const slugs = (res.payload?.results ?? []).map((item) => item.slug);
    const hasMatch = spec.expectedTopSlugs === null
      ? slugs.length === 5 && res.payload.results.every((item) => Number.isFinite(Number(item.matchScore)))
      : slugs.some((slug) => spec.expectedTopSlugs.includes(slug));
    check(`Multi-persona match checks out for ${spec.name}`, res.status === 200 && hasMatch, `got [${slugs.join(', ')}]`);
  }

  const colleges = await guest.request('/colleges?page=1&limit=6');
  check('GET /colleges returns paginated colleges', colleges.status === 200 && colleges.payload?.items?.length > 0 && colleges.payload?.total > 0);
  const collegeOptions = await guest.request('/colleges/options');
  check('GET /colleges/options returns filter values', collegeOptions.status === 200 && collegeOptions.payload?.states?.length > 0);
  check(
    'GET /colleges/options includes structured courses[]',
    collegeOptions.status === 200 && Array.isArray(collegeOptions.payload?.courses) && collegeOptions.payload.courses.length > 0,
  );
  const scholarshipMin = await guest.request('/scholarships?minAmount=50000');
  check(
    'GET /scholarships?minAmount=50000 filters by minimum grant amount',
    scholarshipMin.status === 200
      && Array.isArray(scholarshipMin.payload?.items)
      && scholarshipMin.payload.items.length > 0
      && scholarshipMin.payload.items.every((item) => item.amount !== null && Number(item.amount) >= 50000),
  );
  const college = await guest.request(`/colleges/${colleges.payload.items[0].collegeId}`);
  check('GET /colleges/:id returns a college detail', college.status === 200 && college.payload?.college_id === colleges.payload.items[0].collegeId);

  const exams = await guest.request('/exams?page=1&limit=6');
  check('GET /exams returns paginated exams', exams.status === 200 && exams.payload?.items?.length > 0);
  const exam = await guest.request(`/exams/${exams.payload.items[0].examId}`);
  check('GET /exams/:id returns an exam detail', exam.status === 200 && exam.payload?.exam_id === exams.payload.items[0].examId);

  const scholarships = await guest.request('/scholarships?page=1&limit=6');
  check('GET /scholarships returns paginated scholarships', scholarships.status === 200 && scholarships.payload?.items?.length > 0);
  const scholarshipOptions = await guest.request('/scholarships/options');
  check('GET /scholarships/options returns filter values', scholarshipOptions.status === 200 && scholarshipOptions.payload?.levels?.length > 0);

  // ---------------------------------------------------------------
  // Temporary student account
  // ---------------------------------------------------------------
  const student = new ApiClient('student');
  const registered = await student.request('/auth/register', {
    method: 'POST',
    body: { name: 'Smoke Student', email: TEMP_EMAIL, password: TEMP_PASSWORD },
  });
  await expectStatus('POST /auth/register creates a student session', registered, 201);
  check('Registered user has the student role', registered.payload?.user?.role === 'student', registered.payload?.user?.role);

  const dupRegister = await new ApiClient('dup').request('/auth/register', {
    method: 'POST',
    body: { name: 'Dup Student', email: TEMP_EMAIL, password: TEMP_PASSWORD },
  });
  await expectStatus('POST /auth/register rejects duplicate email with 409', dupRegister, 409);

  const badLogin = await new ApiClient('bad-login').request('/auth/login', {
    method: 'POST',
    body: { email: TEMP_EMAIL, password: 'WrongPassword123!' },
  });
  await expectStatus('POST /auth/login rejects wrong password with 401', badLogin, 401);

  const me = await student.request('/auth/me');
  check('GET /auth/me returns the cookie-backed session', me.status === 200 && me.payload?.user?.email === TEMP_EMAIL);

  const profileUpdate = await student.request('/profile', {
    method: 'PUT',
    body: {
      name: 'Smoke Student', email: TEMP_EMAIL, education: '12th', stream: 'PCM', marks: 91,
      careerGoal: 'Technology', entranceExam: 'JEE',
      interests: ['Technology', 'Artificial Intelligence', 'Data Analysis'],
      skills: ['Programming', 'Problem Solving', 'Analytical Thinking'],
      priorities: ['High Salary', 'Innovation'],
      workPreferences: ['Building Things', 'Working With Technology'],
    },
  });
  check('PUT /profile persists the academic profile', profileUpdate.status === 200 && profileUpdate.payload?.profile?.marks === 91, JSON.stringify(profileUpdate.payload)?.slice(0, 200));

  const assessment = await student.request('/assessments', { method: 'POST', body: profileUpdate.payload.profile });
  check('POST /assessments stores an assessment and results', assessment.status === 201 && assessment.payload?.assessmentId && assessment.payload?.results?.length >= 10, JSON.stringify(assessment.payload)?.slice(0, 200));

  const assessmentList = await student.request('/assessments');
  check('GET /assessments lists the stored attempt', assessmentList.status === 200 && assessmentList.payload?.items?.length >= 1);

  const assessmentId = assessment.payload?.assessmentId;
  const assessmentDetail = await student.request(`/assessments/${assessmentId}`);
  check('GET /assessments/:id returns that attempt with results', assessmentDetail.status === 200 && assessmentDetail.payload?.results?.length >= 10);
  const assessmentAnswers = await student.request(`/assessments/${assessmentId}/answers`);
  check('GET /assessments/:id/answers returns recorded answers', assessmentAnswers.status === 200 && assessmentAnswers.payload?.items?.length > 0);

  const save = await student.request('/saved-careers', { method: 'POST', body: { slug: 'ai-engineer', personalReason: 'Smoke test' } });
  check('POST /saved-careers saves a career', save.status === 201 && save.payload?.saved === true);
  const savedList = await student.request('/saved-careers');
  check('GET /saved-careers returns the saved career with a description', savedList.status === 200 && savedList.payload?.items?.some((item) => item.slug === 'ai-engineer' && item.description), JSON.stringify(savedList.payload)?.slice(0, 200));
  const savedCount = await student.request('/saved-careers/count');
  check('GET /saved-careers/count returns a numeric total', savedCount.status === 200 && Number(savedCount.payload?.total) >= 1);
  await expectStatus('DELETE /saved-careers/:slug removes the saved career', await student.request('/saved-careers/ai-engineer', { method: 'DELETE' }), 200);

  const roadmap = await student.request('/roadmaps/ai-engineer');
  check('GET /roadmaps/:slug returns steps', roadmap.status === 200 && roadmap.payload?.steps?.length > 0);
  const openStep = roadmap.payload.steps.find((step) => !step.completed);
  if (openStep) {
    const toggled = await student.request(`/roadmaps/steps/${openStep.id}`, { method: 'PUT', body: { completed: true } });
    check('PUT /roadmaps/steps/:id completes a step', toggled.status === 200 && toggled.payload?.completed === true);
    const progress = await student.request('/roadmaps/progress');
    check('GET /roadmaps/progress lists the started roadmap', progress.status === 200 && progress.payload?.items?.some((item) => item.careerSlug === 'ai-engineer'));
    const reset = await student.request('/roadmaps/ai-engineer', { method: 'DELETE' });
    check('DELETE /roadmaps/:slug resets progress', reset.status === 200);
  } else {
    check('Roadmap has an incomplete step to toggle', false, 'all seeded steps for the temporary user were already complete');
  }

  const budgetPreview = await student.request('/budgets/preview', {
    method: 'POST',
    body: {
      durationYears: 4,
      items: [
        { itemType: 'tuition', amount: 150000, frequency: 'annual' },
        { itemType: 'hostel', amount: 90000, frequency: 'annual' },
        { itemType: 'books', amount: 12000, frequency: 'one_time' },
        { itemType: 'scholarship', amount: 50000, frequency: 'annual' },
      ],
    },
  });
  check('POST /budgets/preview calculates multi-year totals', budgetPreview.status === 200 && Number(budgetPreview.payload?.totalCourseCost) > 0 && Number(budgetPreview.payload?.remainingExpense) > 0, JSON.stringify(budgetPreview.payload));

  const budgetCreate = await student.request('/budgets', {
    method: 'POST',
    body: {
      planName: `Smoke plan ${stamp}`,
      courseName: 'B.Tech Computer Science',
      durationYears: 4,
      items: [
        { itemType: 'tuition', amount: 150000, frequency: 'annual' },
        { itemType: 'hostel', amount: 90000, frequency: 'annual' },
      ],
    },
  });
  check('POST /budgets stores a budget plan', budgetCreate.status === 201 && budgetCreate.payload?.plan_id, JSON.stringify(budgetCreate.payload)?.slice(0, 200));
  const planId = budgetCreate.payload?.plan_id;
  const budgetUpdate = await student.request(`/budgets/${planId}`, {
    method: 'PUT',
    body: {
      planName: `Smoke plan ${stamp} updated`,
      courseName: 'B.Tech Computer Science',
      durationYears: 4,
      items: [{ itemType: 'tuition', amount: 175000, frequency: 'annual' }],
    },
  });
  check('PUT /budgets/:id updates the plan', budgetUpdate.status === 200 && budgetUpdate.payload?.plan_name?.endsWith('updated'), JSON.stringify(budgetUpdate.payload)?.slice(0, 200));
  const budgetList = await student.request('/budgets');
  check('GET /budgets lists the plan', budgetList.status === 200 && budgetList.payload?.items?.some((plan) => plan.plan_id === planId));
  await expectStatus('DELETE /budgets/:id removes the plan', await student.request(`/budgets/${planId}`, { method: 'DELETE' }), 200);

  const scholarshipId = scholarships.payload.items[0].scholarshipId;
  await expectStatus('POST /scholarships/saved/:id saves a scholarship', await student.request(`/scholarships/saved/${scholarshipId}`, { method: 'POST' }), 201);
  const savedScholarships = await student.request('/scholarships/saved');
  check('GET /scholarships/saved reflects the bookmark', savedScholarships.status === 200 && savedScholarships.payload?.items?.some((item) => item.scholarshipId === scholarshipId));
  await expectStatus('DELETE /scholarships/saved/:id removes the bookmark', await student.request(`/scholarships/saved/${scholarshipId}`, { method: 'DELETE' }), 200);

  const forbiddenDashboard = await student.request('/admin/stats');
  check('Student receives 403 from the admin console', forbiddenDashboard.status === 403, `status ${forbiddenDashboard.status}`);

  // ---------------------------------------------------------------
  // Admin account and CRUD
  // ---------------------------------------------------------------
  const admin = new ApiClient('admin');
  const adminLogin = await admin.request('/auth/login', { method: 'POST', body: { email: 'admin@avenza.test', password: 'Admin@123' } });
  check('Admin login succeeds', adminLogin.status === 200 && adminLogin.payload?.user?.role === 'admin', JSON.stringify(adminLogin.payload)?.slice(0, 160));

  const dashboard = await admin.request('/admin/stats');
  check('GET /admin/stats returns live table counts', dashboard.status === 200 && Number(dashboard.payload?.stats?.total_users) >= 3 && Number(dashboard.payload?.stats?.total_careers) >= 60, JSON.stringify(dashboard.payload?.stats));
  check('Admin dashboard includes the audit trail', Array.isArray(dashboard.payload?.recentLogs));

  const adminOptions = await admin.request('/admin/options');
  check('GET /admin/options returns reference data', adminOptions.status === 200 && adminOptions.payload?.categories?.length > 0 && adminOptions.payload?.courses?.length > 0);

  const adminCareers = await admin.request('/admin/careers?page=1&limit=5');
  check('GET /admin/careers returns an admin table', adminCareers.status === 200 && adminCareers.payload?.items?.length === 5);

  const categoryId = adminOptions.payload.categories[0].category_id;
  const careerSlug = `smoke-career-${stamp}`;
  const careerPayload = {
    title: `Smoke Career ${stamp}`,
    slug: careerSlug,
    categoryId,
    description: 'Temporary career created by the API smoke test and removed at the end of the run.',
    eligibility: 'Temporary eligibility text for the API smoke test.',
    qualifications: 'Temporary qualifications',
    minimumMarks: 50,
    salaryMin: 3,
    salaryMax: 9,
    durationYears: 4,
    growth: 'High',
    difficulty: 'Medium',
    isDemo: true,
    streams: [], skills: [], tools: [], interests: [], exams: [], courses: [], related: [],
  };
  const careerCreate = await admin.request('/admin/careers', { method: 'POST', body: careerPayload });
  check('POST /admin/careers creates a career', careerCreate.status === 201 && careerCreate.payload?.slug === careerSlug, JSON.stringify(careerCreate.payload)?.slice(0, 200));
  const createdCareerId = careerCreate.payload?.career_id;
  const careerUpdate = await admin.request(`/admin/careers/${createdCareerId}`, { method: 'PUT', body: { ...careerPayload, title: `Smoke Career ${stamp} updated` } });
  check('PUT /admin/careers/:id updates a career', careerUpdate.status === 200 && careerUpdate.payload?.title?.endsWith('updated'));
  const careerRead = await admin.request(`/admin/careers/${createdCareerId}`);
  check('GET /admin/careers/:id reads the updated career', careerRead.status === 200 && careerRead.payload?.title?.endsWith('updated'));
  const roadmapSave = await admin.request(`/admin/careers/${createdCareerId}/roadmap`, {
    method: 'PUT',
    body: {
      title: `Smoke Roadmap ${stamp}`,
      description: 'Automated smoke verification roadmap.',
      steps: [
        { title: 'Smoke Step 1', description: 'Verify ordered step creation.', resource: 'AVENZA Docs', activity: 'Run check', durationWeeks: 3 },
      ],
    },
  });
  check('PUT /admin/careers/:id/roadmap saves roadmap and steps', roadmapSave.status === 200 && roadmapSave.payload?.steps?.length === 1);
  const roadmapRead = await admin.request(`/admin/careers/${createdCareerId}/roadmap`);
  check('GET /admin/careers/:id/roadmap returns saved steps', roadmapRead.status === 200 && roadmapRead.payload?.steps?.[0]?.title === 'Smoke Step 1');
  await expectStatus('DELETE /admin/careers/:id removes the career', await admin.request(`/admin/careers/${createdCareerId}`, { method: 'DELETE' }), 200);

  const collegePayload = {
    name: `Smoke College ${stamp}`,
    state: 'Delhi',
    city: 'New Delhi',
    institutionType: 'Private',
    feeMin: 100000,
    feeMax: 200000,
    website: 'https://example.edu',
    notes: 'Temporary smoke-test record.',
    isDemo: true,
    courses: [{ courseId: adminOptions.payload.courses[0].course_id, annualFee: 150000, seats: 60, examIds: [] }],
  };
  const collegeCreate = await admin.request('/admin/colleges', { method: 'POST', body: collegePayload });
  check('POST /admin/colleges creates a college', collegeCreate.status === 201 && collegeCreate.payload?.name === collegePayload.name, JSON.stringify(collegeCreate.payload)?.slice(0, 160));
  const createdCollegeId = collegeCreate.payload?.college_id;
  const collegeUpdate = await admin.request(`/admin/colleges/${createdCollegeId}`, { method: 'PUT', body: { ...collegePayload, city: 'Gurugram' } });
  check('PUT /admin/colleges/:id updates a college', collegeUpdate.status === 200 && collegeUpdate.payload?.city === 'Gurugram');
  await expectStatus('DELETE /admin/colleges/:id removes the college', await admin.request(`/admin/colleges/${createdCollegeId}`, { method: 'DELETE' }), 200);

  const examCode = `SMK${stamp}`.slice(0, 38);
  const examPayload = {
    name: examCode,
    fullName: `Smoke Entrance Exam ${stamp}`,
    website: 'https://example.edu/exam',
    eligibility: 'Temporary eligibility text for the smoke test.',
    description: 'Temporary entrance exam created by the API smoke test.',
  };
  const examCreate = await admin.request('/admin/exams', { method: 'POST', body: examPayload });
  check('POST /admin/exams creates an exam', examCreate.status === 201 && examCreate.payload?.examId, JSON.stringify(examCreate.payload)?.slice(0, 160));
  const createdExamId = examCreate.payload?.examId;
  const examUpdate = await admin.request(`/admin/exams/${createdExamId}`, { method: 'PUT', body: { ...examPayload, fullName: `Smoke Entrance Exam ${stamp} updated` } });
  check('PUT /admin/exams/:id updates an exam', examUpdate.status === 200 && examUpdate.payload?.updated === true);
  await expectStatus('DELETE /admin/exams/:id removes the exam', await admin.request(`/admin/exams/${createdExamId}`, { method: 'DELETE' }), 200);

  const scholarshipPayload = {
    name: `Smoke Scholarship ${stamp}`,
    provider: 'AVENZA Test',
    category: 'Demo',
    educationLevel: '12th',
    stream: 'All',
    eligibility: 'Temporary eligibility text for the smoke test.',
    amount: 25000,
    isVerified: false,
    officialUrl: 'https://example.edu/scholarship',
    notes: 'Temporary smoke-test record.',
    courseIds: [],
  };
  const scholarshipCreate = await admin.request('/admin/scholarships', { method: 'POST', body: scholarshipPayload });
  check('POST /admin/scholarships creates a scholarship', scholarshipCreate.status === 201 && scholarshipCreate.payload?.scholarshipId, JSON.stringify(scholarshipCreate.payload)?.slice(0, 160));
  const createdScholarshipId = scholarshipCreate.payload?.scholarshipId;
  const scholarshipUpdate = await admin.request(`/admin/scholarships/${createdScholarshipId}`, { method: 'PUT', body: { ...scholarshipPayload, amount: 30000 } });
  check('PUT /admin/scholarships/:id updates a scholarship', scholarshipUpdate.status === 200 && scholarshipUpdate.payload?.updated === true);
  await expectStatus('DELETE /admin/scholarships/:id removes the scholarship', await admin.request(`/admin/scholarships/${createdScholarshipId}`, { method: 'DELETE' }), 200);

  const auditLogsRes = await admin.request('/admin/audit-logs?page=1&limit=5');
  check('GET /admin/audit-logs returns paginated logs', auditLogsRes.status === 200 && Array.isArray(auditLogsRes.payload?.items));

  const catList = await admin.request('/admin/categories');
  check('GET /admin/categories lists categories', catList.status === 200 && catList.payload?.items?.length >= 15);
  const catCreate = await admin.request('/admin/categories', { method: 'POST', body: { name: `Smoke Cat ${stamp}`, description: 'Temp smoke category' } });
  const createdCatId = catCreate.payload?.categoryId;
  check('POST /admin/categories creates a category', catCreate.status === 201 && Boolean(createdCatId));
  const catUpdate = await admin.request(`/admin/categories/${createdCatId}`, { method: 'PUT', body: { name: `Smoke Cat ${stamp} U`, description: 'Updated' } });
  check('PUT /admin/categories/:id updates a category', catUpdate.status === 200 && catUpdate.payload?.updated === true);
  await expectStatus('DELETE /admin/categories/:id removes a category', await admin.request(`/admin/categories/${createdCatId}`, { method: 'DELETE' }), 200);

  const skillList = await admin.request('/admin/skills');
  check('GET /admin/skills lists skills', skillList.status === 200 && skillList.payload?.items?.length > 0);
  const skillCreate = await admin.request('/admin/skills', { method: 'POST', body: { name: `Smoke Skill ${stamp}`, skillType: 'technical' } });
  const createdSkillId = skillCreate.payload?.skillId;
  check('POST /admin/skills creates a skill', skillCreate.status === 201 && Boolean(createdSkillId));
  const skillUpdate = await admin.request(`/admin/skills/${createdSkillId}`, { method: 'PUT', body: { name: `Smoke Skill ${stamp} U`, skillType: 'domain' } });
  check('PUT /admin/skills/:id updates a skill', skillUpdate.status === 200 && skillUpdate.payload?.updated === true);
  await expectStatus('DELETE /admin/skills/:id removes a skill', await admin.request(`/admin/skills/${createdSkillId}`, { method: 'DELETE' }), 200);

  const courseList = await admin.request('/admin/courses');
  check('GET /admin/courses lists courses', courseList.status === 200 && courseList.payload?.items?.length > 0);
  const courseCreate = await admin.request('/admin/courses', { method: 'POST', body: { name: `Smoke Course ${stamp}`, level: 'UG', durationYears: 4 } });
  const createdCourseId = courseCreate.payload?.courseId;
  check('POST /admin/courses creates a course', courseCreate.status === 201 && Boolean(createdCourseId));
  const courseUpdate = await admin.request(`/admin/courses/${createdCourseId}`, { method: 'PUT', body: { name: `Smoke Course ${stamp} U`, level: 'PG', durationYears: 2 } });
  check('PUT /admin/courses/:id updates a course', courseUpdate.status === 200 && courseUpdate.payload?.updated === true);
  await expectStatus('DELETE /admin/courses/:id removes a course', await admin.request(`/admin/courses/${createdCourseId}`, { method: 'DELETE' }), 200);
  await expectStatus('Non-admin receives 403 on GET /admin/courses', await student.request('/admin/courses'), 403);

  // ---------------------------------------------------------------
  // Gemini AI endpoints (status, validation, auth, ownership, MySQL, rate limit)
  // ---------------------------------------------------------------
  const aiStatusRes = await guest.request('/ai/status');
  check(
    'GET /ai/status returns capability info without exposing API keys',
    aiStatusRes.status === 200
      && aiStatusRes.payload?.enabled === true
      && typeof aiStatusRes.payload?.model === 'string'
      && aiStatusRes.payload?.apiKey === undefined
      && !JSON.stringify(aiStatusRes.payload).includes('AIza'),
  );

  await expectStatus('Guest receives 401 on GET /ai/counsellor/conversations', await guest.request('/ai/counsellor/conversations'), 401);
  await expectStatus('Guest receives 401 on POST /ai/counsellor/conversations', await guest.request('/ai/counsellor/conversations', { method: 'POST', body: { title: 'Test' } }), 401);
  await expectStatus('Guest receives 401 on GET /ai/roadmaps/saved', await guest.request('/ai/roadmaps/saved'), 401);

  await expectStatus('POST /ai/explain-match rejects invalid careerSlug', await student.request('/ai/explain-match', { method: 'POST', body: { careerSlug: 'Bad Slug!' } }), 400);
  await expectStatus('POST /ai/compare rejects single slug', await student.request('/ai/compare', { method: 'POST', body: { slugs: ['ai-engineer'] } }), 400);
  await expectStatus('POST /ai/roadmaps/generate rejects out-of-range weeklyHours', await student.request('/ai/roadmaps/generate', { method: 'POST', body: { careerSlug: 'ai-engineer', weeklyHours: 400 } }), 400);
  await expectStatus('POST /ai/roadmaps/saved rejects invalid step list', await student.request('/ai/roadmaps/saved', { method: 'POST', body: { careerSlug: 'ai-engineer', title: 'Test', summary: 'Summary', steps: [] } }), 400);

  const convCreate = await student.request('/ai/counsellor/conversations', {
    method: 'POST',
    body: { title: 'New Career Consultation', careerSlug: 'ai-engineer' },
  });
  const convId = convCreate.payload?.conversation?.id;
  check('POST /ai/counsellor/conversations persists conversation in MySQL', convCreate.status === 201 && Boolean(convId));

  await expectStatus(
    'POST /ai/counsellor/conversations/:id/messages rejects short empty message',
    await student.request(`/ai/counsellor/conversations/${convId}/messages`, { method: 'POST', body: { message: 'a' } }),
    400,
  );

  const chatRes = await student.request(`/ai/counsellor/conversations/${convId}/messages`, {
    method: 'POST',
    body: { message: 'What skills should I prioritize for AI Engineering?', careerSlug: 'ai-engineer' },
  });
  check(
    'POST /ai/counsellor/conversations/:id/messages persists turn and returns valid response',
    chatRes.status === 200
      && Boolean(chatRes.payload?.userMessage?.id)
      && Boolean(chatRes.payload?.assistantMessage?.content)
      && ['gemini', 'fallback'].includes(chatRes.payload?.mode),
  );
  if (aiStatusRes.payload?.configured) {
    check('Live Gemini configured key returned gemini mode on chat turn', chatRes.payload?.mode === 'gemini', chatRes.payload?.notice || '');
  }

  const convDetail = await student.request(`/ai/counsellor/conversations/${convId}`);
  check('GET /ai/counsellor/conversations/:id restores both persisted messages', convDetail.status === 200 && convDetail.payload?.messages?.length === 2);

  const aiExplain = await student.request('/ai/explain-match', {
    method: 'POST',
    body: { careerSlug: 'ai-engineer' },
  });
  check(
    'POST /ai/explain-match preserves deterministic score and returns structured explanation',
    aiExplain.status === 200
      && aiExplain.payload?.deterministicScoresPreserved === true
      && Number.isFinite(aiExplain.payload?.matchScore)
      && Array.isArray(aiExplain.payload?.explanation?.whyItMatches),
  );

  const aiRecs = await student.request('/ai/recommendations/insights', {
    method: 'POST',
    body: { careerSlugs: ['ai-engineer', 'data-scientist', 'software-engineer'] },
  });
  check(
    'POST /ai/recommendations/insights preserves scores and returns structured insights',
    aiRecs.status === 200
      && aiRecs.payload?.deterministicScoresPreserved === true
      && Array.isArray(aiRecs.payload?.insights?.nextSteps),
  );

  const aiSwitchRes = await student.request('/ai/switch', {
    method: 'POST',
    body: { currentSlug: 'software-engineer', targetSlug: 'data-scientist' },
  });
  check(
    'POST /ai/switch preserves SQL skill analysis alongside AI guidance',
    aiSwitchRes.status === 200
      && aiSwitchRes.payload?.sqlSkillsPreserved === true
      && Array.isArray(aiSwitchRes.payload?.guidance?.learningPriorities),
  );

  const aiCompareRes = await student.request('/ai/compare', {
    method: 'POST',
    body: { slugs: ['ai-engineer', 'data-scientist'] },
  });
  check(
    'POST /ai/compare summarizes selected careers cleanly',
    aiCompareRes.status === 200 && aiCompareRes.payload?.summary?.careerComparisons?.length === 2,
  );

  const aiRoadmapGen = await student.request('/ai/roadmaps/generate', {
    method: 'POST',
    body: { careerSlug: 'ai-engineer', weeklyHours: 12, targetTimeline: '6 months' },
  });
  check(
    'POST /ai/roadmaps/generate returns validated ordered roadmap steps',
    aiRoadmapGen.status === 200 && Array.isArray(aiRoadmapGen.payload?.roadmap?.steps) && aiRoadmapGen.payload.roadmap.steps.length >= 4,
  );

  const savedAiRes = await student.request('/ai/roadmaps/saved', {
    method: 'POST',
    body: {
      careerSlug: 'ai-engineer',
      title: aiRoadmapGen.payload.roadmap.title,
      summary: aiRoadmapGen.payload.roadmap.summary,
      weeklyHours: 12,
      targetTimeline: '6 months',
      modelUsed: aiRoadmapGen.payload.model,
      steps: aiRoadmapGen.payload.roadmap.steps,
    },
  });
  const savedAiRoadmapId = savedAiRes.payload?.roadmap?.id;
  check(
    'POST /ai/roadmaps/saved stores generated roadmap and steps transactionally in MySQL',
    savedAiRes.status === 201 && Boolean(savedAiRoadmapId) && savedAiRes.payload.roadmap.steps.length >= 4,
  );

  // ---------------------------------------------------------------
  // Session isolation and logout
  // ---------------------------------------------------------------
  const second = new ApiClient('second');
  const secondLogin = await second.request('/auth/login', { method: 'POST', body: { email: 'second@avenza.test', password: 'Second@123' } });
  check('Second student login succeeds', secondLogin.status === 200);
  const secondSaved = await second.request('/saved-careers');
  check("Second student cannot read the temporary student's saved careers", secondSaved.status === 200 && !secondSaved.payload?.items?.some((item) => item.slug === 'ai-engineer' && item.personalReason === 'Smoke test'));

  await expectStatus(
    "Second student cannot read another user's AI conversation",
    await second.request(`/ai/counsellor/conversations/${convId}`),
    404,
  );
  await expectStatus(
    "Second student cannot delete another user's AI conversation",
    await second.request(`/ai/counsellor/conversations/${convId}`, { method: 'DELETE' }),
    404,
  );
  await expectStatus(
    "Second student cannot delete another user's saved AI roadmap",
    await second.request(`/ai/roadmaps/saved/${savedAiRoadmapId}`, { method: 'DELETE' }),
    404,
  );

  await expectStatus('DELETE /ai/roadmaps/saved/:id deletes owner roadmap', await student.request(`/ai/roadmaps/saved/${savedAiRoadmapId}`, { method: 'DELETE' }), 200);
  await expectStatus('DELETE /ai/counsellor/conversations/:id deletes owner conversation', await student.request(`/ai/counsellor/conversations/${convId}`, { method: 'DELETE' }), 200);

  // Verify AI rate limiter returns 429 on burst requests from a dedicated temporary student
  const rlEmail = `smoke-rl-${stamp}@avenza.test`;
  const rlClient = new ApiClient('ratelimit');
  try {
    await rlClient.request('/auth/register', { method: 'POST', body: { name: 'Rate Limit Check', email: rlEmail, password: TEMP_PASSWORD } });
    let hit429 = false;
    for (let i = 0; i < 25; i += 1) {
      const probe = await rlClient.request('/ai/explain-match', { method: 'POST', body: { careerSlug: 'ai-engineer' } });
      if (probe.status === 429) {
        hit429 = true;
        break;
      }
    }
    check('AI endpoints enforce per-user rate limit with HTTP 429', hit429);
  } finally {
    await cleanupUser(rlEmail).catch(() => {});
  }

  await expectStatus('POST /auth/logout signs the temporary student out', await student.request('/auth/logout', { method: 'POST' }), 200);
  const afterLogout = await student.request('/auth/me');
  check('GET /auth/me returns 401 after logout', afterLogout.status === 401, `status ${afterLogout.status}`);

  const removed = await cleanupUser(TEMP_EMAIL);
  check('Temporary student account was removed', removed === 1, `deleted rows: ${removed}`);

  // ---------------------------------------------------------------
  // Summary
  // ---------------------------------------------------------------
  console.log(`\n${results.length - failures}/${results.length} checks passed.`);
  if (failures) {
    console.log(`\n${failures} check(s) failed.`);
    process.exitCode = 1;
  }
}

main().catch(async (error) => {
  console.error('\nSmoke test crashed:', error);
  try {
    await cleanupUser(TEMP_EMAIL);
  } catch (cleanupError) {
    console.error('Cleanup also failed:', cleanupError.message);
  }
  process.exitCode = 1;
});
