import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ShieldCheck, Loader2, Users, Briefcase, School, GraduationCap, Award, Bookmark,
  Plus, Pencil, Trash2, Search, X, RefreshCw, Route, ArrowUp, ArrowDown,
} from 'lucide-react';
import { adminApi, scholarshipApi } from '../../services/api';
import useDocumentTitle from '../../hooks/useDocumentTitle';

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'careers', label: 'Careers' },
  { id: 'categories', label: 'Categories' },
  { id: 'skills', label: 'Skills' },
  { id: 'courses', label: 'Courses' },
  { id: 'colleges', label: 'Colleges' },
  { id: 'exams', label: 'Exams' },
  { id: 'scholarships', label: 'Scholarships' },
];

const PAGE_SIZE = 10;

const GROWTH = ['Moderate', 'High', 'Very High'];
const DIFFICULTY = ['Low', 'Medium', 'High'];
const INSTITUTION_TYPES = ['Government', 'Private', 'Deemed', 'Autonomous'];
const SCHOLARSHIP_CATEGORIES = ['Merit', 'Need-based', 'Girls', 'Minority', 'Sports', 'Research', 'Demo'];
const SCHOLARSHIP_LEVELS = ['10th', '11th', '12th', 'UG', 'PG', 'Doctoral'];
const SCHOLARSHIP_STREAMS = ['All', 'PCM', 'PCB', 'Commerce', 'Arts'];

const splitCsv = (value) => String(value ?? '')
  .split(',')
  .map((item) => item.trim())
  .filter(Boolean);

// MySQL stores audit details in a JSON column, so mysql2 hands back an object
// rather than a string. Render it as a compact, readable one-liner instead of
// handing the object to React as a child.
function formatAuditDetails(details) {
  if (!details) return '';
  if (typeof details === 'string') return details;
  if (Array.isArray(details)) return details.map(formatAuditDetails).join(', ');
  if (typeof details === 'object') {
    return Object.entries(details)
      .filter(([, value]) => value !== null && value !== undefined && value !== '')
      .map(([key, value]) => {
        const label = key.replace(/_/g, ' ');
        if (value && typeof value === 'object') {
          return Array.isArray(value) ? `${label}: ${value.length} item(s)` : `${label}: object`;
        }
        return `${label}: ${value}`;
      })
      .join(' · ');
  }
  return String(details);
}

const EMPTY_CAREER = {
  title: '', slug: '', categoryId: '', description: '', eligibility: '', qualifications: '',
  minimumMarks: 60, salaryMin: 4, salaryMax: 12, durationYears: 4, growth: 'High',
  difficulty: 'Medium', isDemo: true, streams: '', skills: '', tools: '', interests: '',
  exams: '', courses: '', related: '',
};

const EMPTY_COLLEGE = {
  name: '', state: '', city: '', institutionType: 'Private', feeMin: '', feeMax: '',
  website: '', notes: '', isDemo: true,
};

const EMPTY_EXAM = { name: '', fullName: '', website: '', eligibility: '', description: '' };

const EMPTY_SCHOLARSHIP = {
  name: '', provider: '', category: 'Demo', educationLevel: '12th', stream: 'All',
  eligibility: '', amount: '', isVerified: false, officialUrl: '', notes: '', courseIds: [],
};

const SKILL_TYPES = ['technical', 'soft', 'domain'];
const COURSE_LEVELS = ['UG', 'PG', 'Diploma', 'Doctoral'];

const EMPTY_CATEGORY = { name: '', slug: '', description: '' };
const EMPTY_SKILL = { name: '', skillType: 'technical' };
const EMPTY_COURSE = { name: '', level: 'UG', durationYears: 4 };

function Field({ label, children, span }) {
  return (
    <label className={`budget-field ${span ? 'span-2' : ''}`}>
      <span>{label}</span>
      {children}
    </label>
  );
}

export default function AdminDashboard() {
  useDocumentTitle('Admin Console | Avenza');
  const [tab, setTabState] = useState('overview');
  const [dashboard, setDashboard] = useState(null);
  const [options, setOptions] = useState({ categories: [], courses: [], exams: [] });
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);

  const [careers, setCareers] = useState({ items: [], total: 0, pages: 1, page: 1, q: '' });
  const [categories, setCategories] = useState({ items: [], q: '' });
  const [skills, setSkills] = useState({ items: [], q: '' });
  const [courses, setCourses] = useState({ items: [], q: '' });
  const [colleges, setColleges] = useState({ items: [], total: 0, pages: 1, page: 1, q: '' });
  const [exams, setExams] = useState({ items: [], total: 0, pages: 1, page: 1, q: '' });
  const [scholarships, setScholarships] = useState({ items: [], total: 0, pages: 1, page: 1, q: '' });

  const [careerForm, setCareerForm] = useState(null);
  const [categoryForm, setCategoryForm] = useState(null);
  const [skillForm, setSkillForm] = useState(null);
  const [courseForm, setCourseForm] = useState(null);
  const [collegeForm, setCollegeForm] = useState(null);
  const [examForm, setExamForm] = useState(null);
  const [scholarshipForm, setScholarshipForm] = useState(null);
  const [roadmapModal, setRoadmapModal] = useState(null);
  const [auditLogs, setAuditLogs] = useState({ open: false, loading: false, items: [], page: 1, pages: 1, total: 0 });
  const [editingId, setEditingId] = useState(null);
  const [editingCourses, setEditingCourses] = useState([]);
  const [saving, setSaving] = useState(false);

  const flash = (text) => { setMessage(text); setError(''); };

  const refreshOptions = useCallback(async () => {
    try {
      const optionData = await adminApi.options();
      setOptions({
        categories: optionData?.categories ?? [],
        courses: optionData?.courses ?? [],
        exams: optionData?.exams ?? [],
      });
    } catch {
      // Keep existing dropdown options if refresh fails transiently
    }
  }, []);

  useEffect(() => {
    Promise.all([adminApi.dashboard(), adminApi.options()])
      .then(([dashboardData, optionData]) => {
        setDashboard(dashboardData);
        setOptions({
          categories: optionData?.categories ?? [],
          courses: optionData?.courses ?? [],
          exams: optionData?.exams ?? [],
        });
      })
      .catch((loadError) => setError(loadError.message || 'Admin data could not be loaded.'))
      .finally(() => setLoading(false));
  }, []);

  const loadTab = useCallback(async (nextTab, page = 1, q = '') => {
    setError('');
    try {
      if (nextTab === 'careers') {
        const data = await adminApi.careers({ page, limit: PAGE_SIZE, q });
        setCareers({ items: data.items ?? [], total: data.total ?? 0, pages: data.pages ?? 1, page, q });
      } else if (nextTab === 'colleges') {
        const data = await adminApi.colleges({ page, limit: PAGE_SIZE, q });
        setColleges({ items: data.items ?? [], total: data.total ?? 0, pages: data.pages ?? 1, page, q });
      } else if (nextTab === 'exams') {
        const data = await adminApi.exams({ page, limit: PAGE_SIZE, q });
        setExams({ items: data.items ?? [], total: data.total ?? 0, pages: data.pages ?? 1, page, q });
      } else if (nextTab === 'categories') {
        const data = await adminApi.categories();
        setCategories((current) => ({ ...current, items: data.items ?? [] }));
      } else if (nextTab === 'skills') {
        const data = await adminApi.skills();
        setSkills((current) => ({ ...current, items: data.items ?? [] }));
      } else if (nextTab === 'courses') {
        const data = await adminApi.courses();
        setCourses((current) => ({ ...current, items: data.items ?? [] }));
      } else if (nextTab === 'scholarships') {
        const data = await adminApi.scholarships({ page, limit: PAGE_SIZE, q });
        setScholarships({ items: data.items ?? [], total: data.total ?? 0, pages: data.pages ?? 1, page, q });
      }
    } catch (tabError) {
      setError(tabError.message || 'That admin table could not be loaded.');
    }
  }, []);

  const setTab = (nextTab) => {
    setTabState(nextTab);
    setEditingId(null);
    setEditingCourses([]);
    setCareerForm(null);
    setCategoryForm(null);
    setSkillForm(null);
    setCourseForm(null);
    setCollegeForm(null);
    setExamForm(null);
    setScholarshipForm(null);
    setError('');
    setMessage('');
    if (nextTab !== 'overview') {
      loadTab(nextTab, 1, '');
    }
  };

  const loadAuditLogs = async (page = 1) => {
    setAuditLogs((current) => ({ ...current, open: true, loading: true }));
    setError('');
    try {
      const data = await adminApi.auditLogs({ page, limit: 15 });
      setAuditLogs({
        open: true,
        loading: false,
        items: data.items ?? [],
        page: data.page ?? page,
        pages: data.pages ?? 1,
        total: data.total ?? 0,
      });
    } catch (loadError) {
      setAuditLogs((current) => ({ ...current, loading: false }));
      setError(loadError.message || 'Audit logs could not be loaded.');
    }
  };

  const refreshDashboard = async () => {
    try {
      setDashboard(await adminApi.dashboard());
    } catch {
      // Keep the last rendered dashboard when a refresh fails.
    }
  };

  // ---------------- Careers ----------------
  const openCareerCreate = () => {
    setEditingId(null);
    setEditingCourses([]);
    setCareerForm({ ...EMPTY_CAREER, categoryId: options.categories[0]?.category_id ?? '' });
  };

  const openCareerEdit = async (careerId) => {
    setError('');
    try {
      const raw = await adminApi.career(careerId);
      setEditingId(careerId);
      setCareerForm({
        title: raw.title ?? '',
        slug: raw.slug ?? '',
        categoryId: raw.category_id ?? '',
        description: raw.description ?? '',
        eligibility: raw.eligibility ?? '',
        qualifications: raw.qualifications ?? '',
        minimumMarks: raw.minimum_marks ?? 60,
        salaryMin: raw.salary_min ?? 4,
        salaryMax: raw.salary_max ?? 12,
        durationYears: raw.duration_years ?? 4,
        growth: raw.growth ?? 'High',
        difficulty: raw.difficulty ?? 'Medium',
        isDemo: Boolean(raw.is_demo),
        streams: (raw.streams ?? []).join(', '),
        skills: (raw.skills ?? []).join(', '),
        tools: (raw.tools ?? []).join(', '),
        interests: (raw.interests ?? []).join(', '),
        exams: (raw.exams ?? []).join(', '),
        courses: (raw.courses ?? []).join(', '),
        related: (raw.related ?? []).join(', '),
      });
    } catch (loadError) {
      setError(loadError.message || 'The career record could not be loaded.');
    }
  };

  const saveCareer = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    const payload = {
      ...careerForm,
      categoryId: Number(careerForm.categoryId),
      minimumMarks: Number(careerForm.minimumMarks),
      salaryMin: Number(careerForm.salaryMin),
      salaryMax: Number(careerForm.salaryMax),
      durationYears: Number(careerForm.durationYears),
      streams: splitCsv(careerForm.streams),
      skills: splitCsv(careerForm.skills),
      tools: splitCsv(careerForm.tools),
      interests: splitCsv(careerForm.interests),
      exams: splitCsv(careerForm.exams),
      courses: splitCsv(careerForm.courses),
      related: splitCsv(careerForm.related),
    };
    try {
      if (editingId) await adminApi.updateCareer(editingId, payload);
      else await adminApi.createCareer(payload);
      flash(editingId ? 'Career updated.' : 'Career created.');
      setCareerForm(null);
      setEditingId(null);
      await loadTab('careers', careers.page, careers.q);
      await refreshDashboard();
    } catch (saveError) {
      setError(saveError.message || 'The career could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  const deleteCareer = async (row) => {
    if (!window.confirm(`Delete "${row.title}"? Careers referenced by users or recommendations cannot be removed.`)) return;
    try {
      await adminApi.deleteCareer(row.careerId);
      flash('Career deleted.');
      await loadTab('careers', careers.page, careers.q);
      await refreshDashboard();
    } catch (deleteError) {
      setError(deleteError.message || 'The career could not be deleted.');
    }
  };

  const openRoadmapEditor = async (row) => {
    setError('');
    setRoadmapModal({
      careerId: row.careerId,
      careerTitle: row.title,
      title: `${row.title} Learning Roadmap`,
      description: '',
      steps: [],
      loading: true,
      saving: false,
    });
    try {
      const data = await adminApi.roadmap(row.careerId);
      const loadedSteps = (data.steps ?? []).map((step) => ({
        title: step.title ?? '',
        description: step.description ?? '',
        resource: step.resource ?? '',
        activity: step.activity ?? '',
        durationWeeks: step.durationWeeks ?? 4,
      }));
      setRoadmapModal({
        careerId: row.careerId,
        careerTitle: row.title,
        title: data.roadmap?.title ?? `${row.title} Learning Roadmap`,
        description: data.roadmap?.description ?? '',
        steps: loadedSteps.length > 0
          ? loadedSteps
          : [{ title: '', description: '', resource: '', activity: '', durationWeeks: 4 }],
        loading: false,
        saving: false,
      });
    } catch (loadError) {
      setRoadmapModal(null);
      setError(loadError.message || 'The learning roadmap could not be loaded.');
    }
  };

  const updateRoadmapStep = (index, patch) => {
    setRoadmapModal((current) => {
      if (!current) return null;
      const steps = current.steps.map((step, i) => (i === index ? { ...step, ...patch } : step));
      return { ...current, steps };
    });
  };

  const moveRoadmapStep = (index, direction) => {
    setRoadmapModal((current) => {
      if (!current) return null;
      const target = index + direction;
      if (target < 0 || target >= current.steps.length) return current;
      const steps = [...current.steps];
      const [moved] = steps.splice(index, 1);
      steps.splice(target, 0, moved);
      return { ...current, steps };
    });
  };

  const addRoadmapStep = () => {
    setRoadmapModal((current) => (current ? {
      ...current,
      steps: [...current.steps, { title: '', description: '', resource: '', activity: '', durationWeeks: 4 }],
    } : null));
  };

  const removeRoadmapStep = (index) => {
    setRoadmapModal((current) => {
      if (!current || current.steps.length <= 1) return current;
      return { ...current, steps: current.steps.filter((_, i) => i !== index) };
    });
  };

  const saveRoadmapModal = async (event) => {
    event.preventDefault();
    if (!roadmapModal) return;
    setRoadmapModal((current) => ({ ...current, saving: true }));
    setError('');
    try {
      await adminApi.saveRoadmap(roadmapModal.careerId, {
        title: roadmapModal.title,
        description: roadmapModal.description,
        steps: roadmapModal.steps.map((step) => ({
          title: step.title,
          description: step.description,
          resource: step.resource,
          activity: step.activity,
          durationWeeks: Number(step.durationWeeks) || 4,
        })),
      });
      flash(`Roadmap updated for ${roadmapModal.careerTitle}.`);
      setRoadmapModal(null);
      await loadTab('careers', careers.page, careers.q);
      await refreshDashboard();
    } catch (saveError) {
      setRoadmapModal((current) => (current ? { ...current, saving: false } : null));
      setError(saveError.message || 'The roadmap could not be saved.');
    }
  };

  // ---------------- Categories ----------------
  const openCategoryCreate = () => {
    setEditingId(null);
    setCategoryForm({ ...EMPTY_CATEGORY });
  };

  const openCategoryEdit = (row) => {
    setEditingId(row.categoryId);
    setCategoryForm({ name: row.name ?? '', slug: row.slug ?? '', description: row.description ?? '' });
  };

  const saveCategory = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      if (editingId) await adminApi.updateCategory(editingId, categoryForm);
      else await adminApi.createCategory(categoryForm);
      flash(editingId ? 'Category updated.' : 'Category created.');
      setCategoryForm(null);
      setEditingId(null);
      await Promise.all([loadTab('categories'), refreshOptions(), refreshDashboard()]);
    } catch (saveError) {
      setError(saveError.message || 'The category could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  const deleteCategory = async (row) => {
    if (!window.confirm(`Delete category "${row.name}"? Categories with assigned careers cannot be removed.`)) return;
    try {
      await adminApi.deleteCategory(row.categoryId);
      flash('Category deleted.');
      await Promise.all([loadTab('categories'), refreshOptions(), refreshDashboard()]);
    } catch (deleteError) {
      setError(deleteError.message || 'The category could not be deleted.');
    }
  };

  // ---------------- Skills ----------------
  const openSkillCreate = () => {
    setEditingId(null);
    setSkillForm({ ...EMPTY_SKILL });
  };

  const openSkillEdit = (row) => {
    setEditingId(row.skillId);
    setSkillForm({ name: row.name ?? '', skillType: row.skillType ?? 'technical' });
  };

  const saveSkill = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      if (editingId) await adminApi.updateSkill(editingId, skillForm);
      else await adminApi.createSkill(skillForm);
      flash(editingId ? 'Skill updated.' : 'Skill created.');
      setSkillForm(null);
      setEditingId(null);
      await Promise.all([loadTab('skills'), refreshOptions(), refreshDashboard()]);
    } catch (saveError) {
      setError(saveError.message || 'The skill could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  const deleteSkill = async (row) => {
    if (!window.confirm(`Delete skill "${row.name}"? Skills linked to careers or users may be blocked by foreign keys.`)) return;
    try {
      await adminApi.deleteSkill(row.skillId);
      flash('Skill deleted.');
      await Promise.all([loadTab('skills'), refreshOptions(), refreshDashboard()]);
    } catch (deleteError) {
      setError(deleteError.message || 'The skill could not be deleted.');
    }
  };

  // ---------------- Courses ----------------
  const openCourseCreate = () => {
    setEditingId(null);
    setCourseForm({ ...EMPTY_COURSE });
  };

  const openCourseEdit = (row) => {
    setEditingId(row.courseId);
    setCourseForm({
      name: row.name ?? '',
      level: row.level ?? 'UG',
      durationYears: row.durationYears ?? 4,
    });
  };

  const saveCourse = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    const payload = {
      name: courseForm.name,
      level: courseForm.level,
      durationYears: Number(courseForm.durationYears),
    };
    try {
      if (editingId) await adminApi.updateCourse(editingId, payload);
      else await adminApi.createCourse(payload);
      flash(editingId ? 'Course updated.' : 'Course created.');
      setCourseForm(null);
      setEditingId(null);
      await Promise.all([loadTab('courses'), refreshOptions(), refreshDashboard()]);
    } catch (saveError) {
      setError(saveError.message || 'The course could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  const deleteCourse = async (row) => {
    if (!window.confirm(`Delete course "${row.name}"?`)) return;
    try {
      await adminApi.deleteCourse(row.courseId);
      flash('Course deleted.');
      await Promise.all([loadTab('courses'), refreshOptions(), refreshDashboard()]);
    } catch (deleteError) {
      setError(deleteError.message || 'The course could not be deleted.');
    }
  };

  // ---------------- Colleges ----------------
  const addCollegeCourseRow = () => {
    const usedIds = new Set(editingCourses.map((entry) => Number(entry.courseId)));
    const nextOption = options.courses.find((c) => !usedIds.has(Number(c.course_id ?? c.courseId))) ?? options.courses[0];
    if (!nextOption) {
      setError('No courses available yet. Create courses in the Courses tab first.');
      return;
    }
    setEditingCourses((current) => [
      ...current,
      { courseId: nextOption.course_id ?? nextOption.courseId, annualFee: '', seats: '', examIds: [] },
    ]);
  };

  const updateCollegeCourseRow = (index, patch) => {
    setEditingCourses((current) => current.map((entry, i) => (i === index ? { ...entry, ...patch } : entry)));
  };

  const toggleCollegeCourseExam = (index, examId) => {
    const numericId = Number(examId);
    setEditingCourses((current) => current.map((entry, i) => {
      if (i !== index) return entry;
      const existing = (entry.examIds ?? []).map(Number);
      const next = existing.includes(numericId)
        ? existing.filter((id) => id !== numericId)
        : [...existing, numericId];
      return { ...entry, examIds: next };
    }));
  };

  const removeCollegeCourseRow = (index) => {
    setEditingCourses((current) => current.filter((_, i) => i !== index));
  };
  const openCollegeCreate = () => {
    setEditingId(null);
    setEditingCourses([]);
    setCollegeForm({ ...EMPTY_COLLEGE });
  };

  const openCollegeEdit = async (collegeId) => {
    setError('');
    try {
      const raw = await adminApi.college(collegeId);
      setEditingId(collegeId);
      setEditingCourses((raw.courses ?? []).map((course) => ({
        courseId: course.courseId,
        annualFee: course.annualFee,
        seats: course.seats,
        examIds: course.examIds ?? [],
      })));
      setCollegeForm({
        name: raw.name ?? '',
        state: raw.state ?? '',
        city: raw.city ?? '',
        institutionType: raw.institution_type ?? 'Private',
        feeMin: raw.fee_min ?? '',
        feeMax: raw.fee_max ?? '',
        website: raw.website ?? '',
        notes: raw.notes ?? '',
        isDemo: Boolean(raw.is_demo),
      });
    } catch (loadError) {
      setError(loadError.message || 'The college record could not be loaded.');
    }
  };

  const saveCollege = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    const normalizedCourses = editingCourses
      .filter((entry) => entry.courseId)
      .map((entry) => ({
        courseId: Number(entry.courseId),
        annualFee: entry.annualFee === '' || entry.annualFee === null ? null : Number(entry.annualFee),
        seats: entry.seats === '' || entry.seats === null ? null : Number(entry.seats),
        examIds: (entry.examIds ?? []).map(Number).filter(Boolean),
      }));
    const uniqueCourseIds = new Set(normalizedCourses.map((entry) => entry.courseId));
    if (uniqueCourseIds.size !== normalizedCourses.length) {
      setError('Each course can only be added once to a college.');
      setSaving(false);
      return;
    }
    const payload = {
      ...collegeForm,
      feeMin: collegeForm.feeMin === '' ? null : Number(collegeForm.feeMin),
      feeMax: collegeForm.feeMax === '' ? null : Number(collegeForm.feeMax),
      courses: normalizedCourses,
    };
    try {
      if (editingId) await adminApi.updateCollege(editingId, payload);
      else await adminApi.createCollege(payload);
      flash(editingId ? 'College updated.' : 'College created.');
      setCollegeForm(null);
      setEditingId(null);
      await loadTab('colleges', colleges.page, colleges.q);
      await refreshDashboard();
    } catch (saveError) {
      setError(saveError.message || 'The college could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  const deleteCollege = async (row) => {
    if (!window.confirm(`Delete "${row.name}"?`)) return;
    try {
      await adminApi.deleteCollege(row.collegeId);
      flash('College deleted.');
      await loadTab('colleges', colleges.page, colleges.q);
      await refreshDashboard();
    } catch (deleteError) {
      setError(deleteError.message || 'The college could not be deleted.');
    }
  };

  // ---------------- Exams ----------------
  const openExamCreate = () => {
    setEditingId(null);
    setExamForm({ ...EMPTY_EXAM });
  };

  const openExamEdit = (row) => {
    setEditingId(row.examId);
    setExamForm({
      name: row.name ?? '',
      fullName: row.fullName ?? '',
      website: row.website ?? '',
      eligibility: row.eligibility ?? '',
      description: row.description ?? '',
    });
  };

  const saveExam = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      if (editingId) await adminApi.updateExam(editingId, examForm);
      else await adminApi.createExam(examForm);
      flash(editingId ? 'Exam updated.' : 'Exam created.');
      setExamForm(null);
      setEditingId(null);
      await loadTab('exams', exams.page, exams.q);
      await refreshDashboard();
    } catch (saveError) {
      setError(saveError.message || 'The exam could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  const deleteExam = async (row) => {
    if (!window.confirm(`Delete exam "${row.name}"?`)) return;
    try {
      await adminApi.deleteExam(row.examId);
      flash('Exam deleted.');
      await loadTab('exams', exams.page, exams.q);
      await refreshDashboard();
    } catch (deleteError) {
      setError(deleteError.message || 'The exam could not be deleted.');
    }
  };

  // ---------------- Scholarships ----------------
  const openScholarshipCreate = () => {
    setEditingId(null);
    setEditingCourses([]);
    setScholarshipForm({ ...EMPTY_SCHOLARSHIP });
  };

  const openScholarshipEdit = async (scholarshipId) => {
    setError('');
    try {
      const raw = await scholarshipApi.detail(scholarshipId);
      setEditingId(scholarshipId);
      setEditingCourses((raw.courses ?? []).map((course) => course.courseId));
      setScholarshipForm({
        name: raw.name ?? '',
        provider: raw.provider ?? '',
        category: raw.category ?? 'Demo',
        educationLevel: raw.educationLevel ?? '12th',
        stream: raw.stream ?? 'All',
        eligibility: raw.eligibility ?? '',
        amount: raw.amount ?? '',
        isVerified: Boolean(raw.isVerified),
        officialUrl: raw.officialUrl ?? '',
        notes: raw.notes ?? '',
        courseIds: (raw.courses ?? []).map((course) => course.courseId),
      });
    } catch (loadError) {
      setError(loadError.message || 'The scholarship record could not be loaded.');
    }
  };

  const saveScholarship = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    const payload = {
      ...scholarshipForm,
      amount: scholarshipForm.amount === '' ? null : Number(scholarshipForm.amount),
      courseIds: scholarshipForm.courseIds ?? [],
    };
    try {
      if (editingId) await adminApi.updateScholarship(editingId, payload);
      else await adminApi.createScholarship(payload);
      flash(editingId ? 'Scholarship updated.' : 'Scholarship created.');
      setScholarshipForm(null);
      setEditingId(null);
      await loadTab('scholarships', scholarships.page, scholarships.q);
      await refreshDashboard();
    } catch (saveError) {
      setError(saveError.message || 'The scholarship could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  const deleteScholarship = async (row) => {
    if (!window.confirm(`Delete scholarship "${row.name}"?`)) return;
    try {
      await adminApi.deleteScholarship(row.scholarshipId);
      flash('Scholarship deleted.');
      await loadTab('scholarships', scholarships.page, scholarships.q);
      await refreshDashboard();
    } catch (deleteError) {
      setError(deleteError.message || 'The scholarship could not be deleted.');
    }
  };

  const stats = dashboard?.stats ?? {};

  return (
    <motion.div
      className="dash-home"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
    >
      <div className="dash-page-header surface-card dash-page-header-row">
        <div>
          <span className="section-kicker">Administrator Access</span>
          <h1 className="dash-welcome-title">Admin console</h1>
          <p className="dash-welcome-sub">
            Manage careers, institutions, exams, scholarships, and audit trails. All updates are role-verified on the server.
          </p>
        </div>
        <button type="button" className="btn btn-secondary btn-sm" onClick={refreshDashboard}>
          <RefreshCw size={14} /> Refresh stats
        </button>
      </div>

      <div className="admin-tabs" role="tablist" aria-label="Admin sections">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            className={`admin-tab ${tab === item.id ? 'active' : ''}`}
            onClick={() => { setTab(item.id); setMessage(''); setError(''); }}
          >
            {item.label}
          </button>
        ))}
      </div>

      {error && <p className="catalog-error" role="alert">{error}</p>}
      {message && <p className="profile-alert-success" role="status">{message}</p>}

      {loading ? (
        <div className="catalog-loading" role="status">
          <Loader2 size={20} className="spinning" />
          <span>Loading admin console…</span>
        </div>
      ) : tab === 'overview' ? (
        <>
          <div className="admin-stat-grid">
            {[
              [Users, 'Users', stats.total_users],
              [Briefcase, 'Careers', stats.total_careers],
              [School, 'Colleges', stats.total_colleges],
              [GraduationCap, 'Exams', stats.total_exams],
              [Award, 'Scholarships', stats.total_scholarships],
              [Bookmark, 'Saved careers', stats.total_saved_careers],
              [Users, 'Assessments', stats.total_assessments],
              [Bookmark, 'Completed steps', stats.total_completed_steps],
            ].map(([Icon, label, value]) => (
              <div key={label} className="admin-stat surface-card">
                <span><Icon size={13} /> {label}</span>
                <strong>{value ?? '—'}</strong>
              </div>
            ))}
          </div>

          <section className="budget-panel surface-card">
            <div>
              <span className="pane-tag">Audit Trail</span>
              <h2 className="roadmap-progress-title">Recent admin activity</h2>
            </div>
            {(dashboard?.recentLogs ?? []).length === 0 ? (
              <p className="detail-muted">No audit entries have been recorded yet.</p>
            ) : (
              <div className="budget-plan-list">
                {dashboard.recentLogs.map((log) => (
                  <div key={log.log_id} className="admin-audit-row">
                    <ShieldCheck size={15} />
                    <span>
                      <strong>{log.actor_name ?? 'System'}</strong> performed <strong>{log.action}</strong>
                      {log.table_name ? ` on ${log.table_name}` : ''}
                      {log.record_id ? ` #${log.record_id}` : ''}
                      <span className="detail-muted"> · {new Date(log.created_at).toLocaleString()}</span>
                      {log.details && (
                        <span className="detail-muted"> · {formatAuditDetails(log.details)}</span>
                      )}
                    </span>
                  </div>
                ))}
              </div>
            )}
            <div className="admin-audit-controls">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => (auditLogs.open ? setAuditLogs((current) => ({ ...current, open: false })) : loadAuditLogs(1))}
              >
                {auditLogs.open ? 'Hide full audit log' : 'View full paginated audit log'}
              </button>
              {auditLogs.open && (
                <span className="detail-muted">Showing page {auditLogs.page} of {auditLogs.pages} ({auditLogs.total} entries)</span>
              )}
            </div>

            {auditLogs.open && (
              <div className="admin-audit-panel">
                {auditLogs.loading ? (
                  <p className="detail-muted"><Loader2 size={14} className="spinning" /> Loading audit entries…</p>
                ) : (
                  <>
                    <div className="admin-table-wrap">
                      <table className="admin-table">
                        <thead>
                          <tr>
                            <th>Time</th>
                            <th>Actor</th>
                            <th>Action</th>
                            <th>Table</th>
                            <th>Record</th>
                            <th>Details</th>
                          </tr>
                        </thead>
                        <tbody>
                          {auditLogs.items.map((row) => (
                            <tr key={row.log_id}>
                              <td>{new Date(row.created_at).toLocaleString()}</td>
                              <td>{row.actor_name || `User #${row.actor_user_id ?? 'system'}`}</td>
                              <td><strong>{row.action}</strong></td>
                              <td>{row.table_name}</td>
                              <td>{row.record_id ?? '—'}</td>
                              <td>{row.details ? formatAuditDetails(row.details) : '—'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <AdminPager data={auditLogs} onPage={(page) => loadAuditLogs(page)} />
                  </>
                )}
              </div>
            )}
          </section>
        </>
      ) : tab === 'careers' ? (
        <>
          <div className="catalog-controls surface-card">
            <label className="catalog-search">
              <Search size={16} />
              <input
                type="search"
                value={careers.q}
                onChange={(event) => setCareers((current) => ({ ...current, q: event.target.value }))}
                onKeyDown={(event) => { if (event.key === 'Enter') loadTab('careers', 1, careers.q); }}
                placeholder="Search careers by title or slug"
              />
            </label>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => loadTab('careers', 1, careers.q)}>
              Search
            </button>
            <button type="button" className="btn btn-primary btn-sm" onClick={openCareerCreate}>
              <Plus size={14} /> New career
            </button>
          </div>

          {careerForm && (
            <form className="admin-form surface-card" onSubmit={saveCareer}>
              <Field label="Title"><input value={careerForm.title} onChange={(e) => setCareerForm({ ...careerForm, title: e.target.value })} required /></Field>
              <Field label="Slug (optional)"><input value={careerForm.slug} onChange={(e) => setCareerForm({ ...careerForm, slug: e.target.value })} placeholder="auto-generated" /></Field>
              <Field label="Category">
                <select value={careerForm.categoryId} onChange={(e) => setCareerForm({ ...careerForm, categoryId: e.target.value })} required>
                  <option value="">Select category</option>
                  {options.categories.map((category) => (
                    <option key={category.category_id} value={category.category_id}>{category.name}</option>
                  ))}
                </select>
              </Field>
              <Field label="Minimum marks (%)"><input type="number" min="0" max="100" value={careerForm.minimumMarks} onChange={(e) => setCareerForm({ ...careerForm, minimumMarks: e.target.value })} required /></Field>
              <Field label="Salary min (LPA)"><input type="number" min="0" step="0.5" value={careerForm.salaryMin} onChange={(e) => setCareerForm({ ...careerForm, salaryMin: e.target.value })} required /></Field>
              <Field label="Salary max (LPA)"><input type="number" min="0" step="0.5" value={careerForm.salaryMax} onChange={(e) => setCareerForm({ ...careerForm, salaryMax: e.target.value })} required /></Field>
              <Field label="Duration (years)"><input type="number" min="0.5" max="10" step="0.5" value={careerForm.durationYears} onChange={(e) => setCareerForm({ ...careerForm, durationYears: e.target.value })} required /></Field>
              <Field label="Growth">
                <select value={careerForm.growth} onChange={(e) => setCareerForm({ ...careerForm, growth: e.target.value })}>
                  {GROWTH.map((value) => <option key={value} value={value}>{value}</option>)}
                </select>
              </Field>
              <Field label="Difficulty">
                <select value={careerForm.difficulty} onChange={(e) => setCareerForm({ ...careerForm, difficulty: e.target.value })}>
                  {DIFFICULTY.map((value) => <option key={value} value={value}>{value}</option>)}
                </select>
              </Field>
              <Field label="Streams (comma separated)"><input value={careerForm.streams} onChange={(e) => setCareerForm({ ...careerForm, streams: e.target.value })} placeholder="PCM, Other" /></Field>
              <Field label="Core skills (comma separated)"><input value={careerForm.skills} onChange={(e) => setCareerForm({ ...careerForm, skills: e.target.value })} placeholder="Programming, Problem Solving" /></Field>
              <Field label="Supporting tools (comma separated)"><input value={careerForm.tools} onChange={(e) => setCareerForm({ ...careerForm, tools: e.target.value })} /></Field>
              <Field label="Interests (comma separated)"><input value={careerForm.interests} onChange={(e) => setCareerForm({ ...careerForm, interests: e.target.value })} /></Field>
              <Field label="Exams (comma separated)"><input value={careerForm.exams} onChange={(e) => setCareerForm({ ...careerForm, exams: e.target.value })} /></Field>
              <Field label="Courses (comma separated)"><input value={careerForm.courses} onChange={(e) => setCareerForm({ ...careerForm, courses: e.target.value })} /></Field>
              <Field label="Related careers (slugs)"><input value={careerForm.related} onChange={(e) => setCareerForm({ ...careerForm, related: e.target.value })} placeholder="data-scientist, ai-engineer" /></Field>
              <Field label="Description" span><textarea className="admin-textarea" value={careerForm.description} onChange={(e) => setCareerForm({ ...careerForm, description: e.target.value })} required /></Field>
              <Field label="Eligibility" span><textarea className="admin-textarea" value={careerForm.eligibility} onChange={(e) => setCareerForm({ ...careerForm, eligibility: e.target.value })} required /></Field>
              <Field label="Qualifications" span><textarea className="admin-textarea" value={careerForm.qualifications} onChange={(e) => setCareerForm({ ...careerForm, qualifications: e.target.value })} required /></Field>
              <label className="budget-field span-2" style={{ flexDirection: 'row', alignItems: 'center' }}>
                <input type="checkbox" checked={careerForm.isDemo} onChange={(e) => setCareerForm({ ...careerForm, isDemo: e.target.checked })} />
                <span>Mark as illustrative demo data</span>
              </label>
              <div className="admin-form-actions">
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => { setCareerForm(null); setEditingId(null); }}>
                  <X size={14} /> Cancel
                </button>
                <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
                  {saving ? <Loader2 size={14} className="spinning" /> : null}
                  {editingId ? 'Update career' : 'Create career'}
                </button>
              </div>
            </form>
          )}

          <div className="admin-table-wrap surface-card">
            <table className="admin-table">
              <thead>
                <tr><th>Title</th><th>Category</th><th>Min marks</th><th>Salary</th><th>Skills</th><th>Steps</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {careers.items.map((row) => (
                  <tr key={row.careerId}>
                    <td>{row.title}<br /><span className="detail-muted">/{row.slug}</span></td>
                    <td>{row.category}</td>
                    <td>{row.minimumMarks}%</td>
                    <td>{row.salaryMin}–{row.salaryMax} L</td>
                    <td>{row.skillCount}</td>
                    <td>{row.stepCount}</td>
                    <td>
                      <div className="catalog-card-actions">
                        <button type="button" className="catalog-icon-btn" onClick={() => openRoadmapEditor(row)} aria-label="Edit career roadmap" title="Edit roadmap"><Route size={14} /></button>
                        <button type="button" className="catalog-icon-btn" onClick={() => openCareerEdit(row.careerId)} aria-label="Edit career" title="Edit career"><Pencil size={14} /></button>
                        <button type="button" className="catalog-icon-btn" onClick={() => deleteCareer(row)} aria-label="Delete career" title="Delete career"><Trash2 size={14} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <AdminPager data={careers} onPage={(page) => loadTab('careers', page, careers.q)} />
        </>
      ) : tab === 'colleges' ? (
        <>
          <div className="catalog-controls surface-card">
            <label className="catalog-search">
              <Search size={16} />
              <input
                type="search"
                value={colleges.q}
                onChange={(event) => setColleges((current) => ({ ...current, q: event.target.value }))}
                onKeyDown={(event) => { if (event.key === 'Enter') loadTab('colleges', 1, colleges.q); }}
                placeholder="Search colleges"
              />
            </label>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => loadTab('colleges', 1, colleges.q)}>Search</button>
            <button type="button" className="btn btn-primary btn-sm" onClick={openCollegeCreate}><Plus size={14} /> New college</button>
          </div>

          {collegeForm && (
            <form className="admin-form surface-card" onSubmit={saveCollege}>
              <Field label="College name" span><input value={collegeForm.name} onChange={(e) => setCollegeForm({ ...collegeForm, name: e.target.value })} required /></Field>
              <Field label="State"><input value={collegeForm.state} onChange={(e) => setCollegeForm({ ...collegeForm, state: e.target.value })} required /></Field>
              <Field label="City"><input value={collegeForm.city} onChange={(e) => setCollegeForm({ ...collegeForm, city: e.target.value })} required /></Field>
              <Field label="Institution type">
                <select value={collegeForm.institutionType} onChange={(e) => setCollegeForm({ ...collegeForm, institutionType: e.target.value })}>
                  {INSTITUTION_TYPES.map((value) => <option key={value} value={value}>{value}</option>)}
                </select>
              </Field>
              <Field label="Minimum annual fee"><input type="number" min="0" value={collegeForm.feeMin} onChange={(e) => setCollegeForm({ ...collegeForm, feeMin: e.target.value })} /></Field>
              <Field label="Maximum annual fee"><input type="number" min="0" value={collegeForm.feeMax} onChange={(e) => setCollegeForm({ ...collegeForm, feeMax: e.target.value })} /></Field>
              <Field label="Website" span><input value={collegeForm.website} onChange={(e) => setCollegeForm({ ...collegeForm, website: e.target.value })} placeholder="https://" /></Field>
              <Field label="Notes" span><textarea className="admin-textarea" value={collegeForm.notes} onChange={(e) => setCollegeForm({ ...collegeForm, notes: e.target.value })} /></Field>
              <div className="admin-course-picker span-2">
                <div className="admin-course-picker-head">
                  <span>Courses offered, annual fees &amp; accepted exams ({editingCourses.length})</span>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={addCollegeCourseRow}>
                    <Plus size={14} /> Add course
                  </button>
                </div>
                {editingCourses.length === 0 ? (
                  <p className="detail-muted">No courses linked yet. Click &ldquo;Add course&rdquo; to attach a degree and accepted entrance exams.</p>
                ) : (
                  editingCourses.map((entry, index) => (
                    <div key={`${entry.courseId}-${index}`} className="admin-course-entry">
                      <div className="admin-course-row">
                        <Field label="Course">
                          <select
                            value={entry.courseId}
                            onChange={(e) => updateCollegeCourseRow(index, { courseId: Number(e.target.value) })}
                          >
                            {options.courses.map((course) => {
                              const cid = course.course_id ?? course.courseId;
                              return (
                                <option key={cid} value={cid}>
                                  {course.name} ({course.level})
                                </option>
                              );
                            })}
                          </select>
                        </Field>
                        <Field label="Annual fee (₹)">
                          <input
                            type="number"
                            min="0"
                            value={entry.annualFee ?? ''}
                            onChange={(e) => updateCollegeCourseRow(index, { annualFee: e.target.value })}
                            placeholder="Optional"
                          />
                        </Field>
                        <Field label="Seats">
                          <input
                            type="number"
                            min="1"
                            value={entry.seats ?? ''}
                            onChange={(e) => updateCollegeCourseRow(index, { seats: e.target.value })}
                            placeholder="Optional"
                          />
                        </Field>
                        <button
                          type="button"
                          className="catalog-icon-btn"
                          onClick={() => removeCollegeCourseRow(index)}
                          aria-label="Remove course row"
                          title="Remove course"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                      <div className="admin-exam-pills" role="group" aria-label="Accepted entrance exams">
                        {options.exams.map((exam) => {
                          const eid = Number(exam.examId ?? exam.exam_id);
                          const active = (entry.examIds ?? []).map(Number).includes(eid);
                          return (
                            <button
                              key={eid}
                              type="button"
                              className={`admin-exam-pill ${active ? 'active' : ''}`}
                              onClick={() => toggleCollegeCourseExam(index, eid)}
                            >
                              {exam.name}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))
                )}
              </div>
              <div className="admin-form-actions">
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => { setCollegeForm(null); setEditingId(null); }}>
                  <X size={14} /> Cancel
                </button>
                <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
                  {saving ? <Loader2 size={14} className="spinning" /> : null}
                  {editingId ? 'Update college' : 'Create college'}
                </button>
              </div>
            </form>
          )}

          <div className="admin-table-wrap surface-card">
            <table className="admin-table">
              <thead><tr><th>Name</th><th>Location</th><th>Type</th><th>Fee range</th><th>Courses</th><th>Actions</th></tr></thead>
              <tbody>
                {colleges.items.map((row) => (
                  <tr key={row.collegeId}>
                    <td>{row.name}</td>
                    <td>{row.city}, {row.state}</td>
                    <td>{row.institutionType}</td>
                    <td>{row.feeMin ?? '—'} – {row.feeMax ?? '—'}</td>
                    <td>{row.courseCount}</td>
                    <td>
                      <div className="catalog-card-actions">
                        <button type="button" className="catalog-icon-btn" onClick={() => openCollegeEdit(row.collegeId)} aria-label="Edit college"><Pencil size={14} /></button>
                        <button type="button" className="catalog-icon-btn" onClick={() => deleteCollege(row)} aria-label="Delete college"><Trash2 size={14} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <AdminPager data={colleges} onPage={(page) => loadTab('colleges', page, colleges.q)} />
        </>
      ) : tab === 'exams' ? (
        <>
          <div className="catalog-controls surface-card">
            <label className="catalog-search">
              <Search size={16} />
              <input
                type="search"
                value={exams.q}
                onChange={(event) => setExams((current) => ({ ...current, q: event.target.value }))}
                onKeyDown={(event) => { if (event.key === 'Enter') loadTab('exams', 1, exams.q); }}
                placeholder="Search exams"
              />
            </label>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => loadTab('exams', 1, exams.q)}>Search</button>
            <button type="button" className="btn btn-primary btn-sm" onClick={openExamCreate}><Plus size={14} /> New exam</button>
          </div>

          {examForm && (
            <form className="admin-form surface-card" onSubmit={saveExam}>
              <Field label="Exam code"><input value={examForm.name} onChange={(e) => setExamForm({ ...examForm, name: e.target.value })} placeholder="JEE" required /></Field>
              <Field label="Full name"><input value={examForm.fullName} onChange={(e) => setExamForm({ ...examForm, fullName: e.target.value })} required /></Field>
              <Field label="Website" span><input value={examForm.website} onChange={(e) => setExamForm({ ...examForm, website: e.target.value })} /></Field>
              <Field label="Eligibility" span><textarea className="admin-textarea" value={examForm.eligibility} onChange={(e) => setExamForm({ ...examForm, eligibility: e.target.value })} required /></Field>
              <Field label="Description" span><textarea className="admin-textarea" value={examForm.description} onChange={(e) => setExamForm({ ...examForm, description: e.target.value })} required /></Field>
              <div className="admin-form-actions">
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => { setExamForm(null); setEditingId(null); }}>
                  <X size={14} /> Cancel
                </button>
                <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
                  {saving ? <Loader2 size={14} className="spinning" /> : null}
                  {editingId ? 'Update exam' : 'Create exam'}
                </button>
              </div>
            </form>
          )}

          <div className="admin-table-wrap surface-card">
            <table className="admin-table">
              <thead><tr><th>Code</th><th>Full name</th><th>Careers</th><th>Website</th><th>Actions</th></tr></thead>
              <tbody>
                {exams.items.map((row) => (
                  <tr key={row.examId}>
                    <td>{row.name}</td>
                    <td>{row.fullName}</td>
                    <td>{row.careerCount}</td>
                    <td className="detail-muted">{row.website || '—'}</td>
                    <td>
                      <div className="catalog-card-actions">
                        <button type="button" className="catalog-icon-btn" onClick={() => openExamEdit(row)} aria-label="Edit exam"><Pencil size={14} /></button>
                        <button type="button" className="catalog-icon-btn" onClick={() => deleteExam(row)} aria-label="Delete exam"><Trash2 size={14} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <AdminPager data={exams} onPage={(page) => loadTab('exams', page, exams.q)} />
        </>
      ) : tab === 'categories' ? (
        <>
          <div className="catalog-controls surface-card">
            <label className="catalog-search">
              <Search size={16} />
              <input
                type="search"
                value={categories.q}
                onChange={(event) => setCategories((current) => ({ ...current, q: event.target.value }))}
                placeholder="Filter categories"
              />
            </label>
            <button type="button" className="btn btn-primary btn-sm" onClick={openCategoryCreate}><Plus size={14} /> New category</button>
          </div>

          {categoryForm && (
            <form className="admin-form surface-card" onSubmit={saveCategory}>
              <Field label="Category name"><input value={categoryForm.name} onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })} required /></Field>
              <Field label="Slug (optional)"><input value={categoryForm.slug} onChange={(e) => setCategoryForm({ ...categoryForm, slug: e.target.value })} placeholder="auto-generated-from-name" /></Field>
              <Field label="Description" span><textarea className="admin-textarea" value={categoryForm.description} onChange={(e) => setCategoryForm({ ...categoryForm, description: e.target.value })} /></Field>
              <div className="admin-form-actions">
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => { setCategoryForm(null); setEditingId(null); }}><X size={14} /> Cancel</button>
                <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
                  {saving ? <Loader2 size={14} className="spinning" /> : null}
                  {editingId ? 'Update category' : 'Create category'}
                </button>
              </div>
            </form>
          )}

          <div className="admin-table-wrap surface-card">
            <table className="admin-table">
              <thead><tr><th>Name</th><th>Slug</th><th>Description</th><th>Careers</th><th>Actions</th></tr></thead>
              <tbody>
                {categories.items
                  .filter((row) => !categories.q.trim() || `${row.name} ${row.slug}`.toLowerCase().includes(categories.q.trim().toLowerCase()))
                  .map((row) => (
                    <tr key={row.categoryId}>
                      <td>{row.name}</td>
                      <td><code>{row.slug}</code></td>
                      <td>{row.description || '—'}</td>
                      <td>{row.careerCount}</td>
                      <td>
                        <div className="catalog-card-actions">
                          <button type="button" className="catalog-icon-btn" onClick={() => openCategoryEdit(row)} aria-label="Edit category"><Pencil size={14} /></button>
                          <button type="button" className="catalog-icon-btn" onClick={() => deleteCategory(row)} aria-label="Delete category"><Trash2 size={14} /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </>
      ) : tab === 'skills' ? (
        <>
          <div className="catalog-controls surface-card">
            <label className="catalog-search">
              <Search size={16} />
              <input
                type="search"
                value={skills.q}
                onChange={(event) => setSkills((current) => ({ ...current, q: event.target.value }))}
                placeholder="Filter skills"
              />
            </label>
            <button type="button" className="btn btn-primary btn-sm" onClick={openSkillCreate}><Plus size={14} /> New skill</button>
          </div>

          {skillForm && (
            <form className="admin-form surface-card" onSubmit={saveSkill}>
              <Field label="Skill name"><input value={skillForm.name} onChange={(e) => setSkillForm({ ...skillForm, name: e.target.value })} required /></Field>
              <Field label="Skill type">
                <select value={skillForm.skillType} onChange={(e) => setSkillForm({ ...skillForm, skillType: e.target.value })}>
                  {SKILL_TYPES.map((value) => <option key={value} value={value}>{value}</option>)}
                </select>
              </Field>
              <div className="admin-form-actions">
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => { setSkillForm(null); setEditingId(null); }}><X size={14} /> Cancel</button>
                <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
                  {saving ? <Loader2 size={14} className="spinning" /> : null}
                  {editingId ? 'Update skill' : 'Create skill'}
                </button>
              </div>
            </form>
          )}

          <div className="admin-table-wrap surface-card">
            <table className="admin-table">
              <thead><tr><th>Name</th><th>Type</th><th>Linked Careers</th><th>Actions</th></tr></thead>
              <tbody>
                {skills.items
                  .filter((row) => !skills.q.trim() || `${row.name} ${row.skillType}`.toLowerCase().includes(skills.q.trim().toLowerCase()))
                  .map((row) => (
                    <tr key={row.skillId}>
                      <td>{row.name}</td>
                      <td>{row.skillType}</td>
                      <td>{row.careerCount}</td>
                      <td>
                        <div className="catalog-card-actions">
                          <button type="button" className="catalog-icon-btn" onClick={() => openSkillEdit(row)} aria-label="Edit skill"><Pencil size={14} /></button>
                          <button type="button" className="catalog-icon-btn" onClick={() => deleteSkill(row)} aria-label="Delete skill"><Trash2 size={14} /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </>
      ) : tab === 'courses' ? (
        <>
          <div className="catalog-controls surface-card">
            <label className="catalog-search">
              <Search size={16} />
              <input
                type="search"
                value={courses.q}
                onChange={(event) => setCourses((current) => ({ ...current, q: event.target.value }))}
                placeholder="Filter courses"
              />
            </label>
            <button type="button" className="btn btn-primary btn-sm" onClick={openCourseCreate}><Plus size={14} /> New course</button>
          </div>

          {courseForm && (
            <form className="admin-form surface-card" onSubmit={saveCourse}>
              <Field label="Course name" span><input value={courseForm.name} onChange={(e) => setCourseForm({ ...courseForm, name: e.target.value })} required /></Field>
              <Field label="Level">
                <select value={courseForm.level} onChange={(e) => setCourseForm({ ...courseForm, level: e.target.value })}>
                  {COURSE_LEVELS.map((value) => <option key={value} value={value}>{value}</option>)}
                </select>
              </Field>
              <Field label="Duration (years)"><input type="number" step="0.5" min="0.5" max="10" value={courseForm.durationYears} onChange={(e) => setCourseForm({ ...courseForm, durationYears: e.target.value })} required /></Field>
              <div className="admin-form-actions">
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => { setCourseForm(null); setEditingId(null); }}><X size={14} /> Cancel</button>
                <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
                  {saving ? <Loader2 size={14} className="spinning" /> : null}
                  {editingId ? 'Update course' : 'Create course'}
                </button>
              </div>
            </form>
          )}

          <div className="admin-table-wrap surface-card">
            <table className="admin-table">
              <thead><tr><th>Course</th><th>Level</th><th>Duration</th><th>Colleges</th><th>Careers</th><th>Actions</th></tr></thead>
              <tbody>
                {courses.items
                  .filter((row) => !courses.q.trim() || `${row.name} ${row.level}`.toLowerCase().includes(courses.q.trim().toLowerCase()))
                  .map((row) => (
                    <tr key={row.courseId}>
                      <td>{row.name}</td>
                      <td>{row.level}</td>
                      <td>{row.durationYears} yrs</td>
                      <td>{row.collegeCount}</td>
                      <td>{row.careerCount}</td>
                      <td>
                        <div className="catalog-card-actions">
                          <button type="button" className="catalog-icon-btn" onClick={() => openCourseEdit(row)} aria-label="Edit course"><Pencil size={14} /></button>
                          <button type="button" className="catalog-icon-btn" onClick={() => deleteCourse(row)} aria-label="Delete course"><Trash2 size={14} /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <>
          <div className="catalog-controls surface-card">
            <label className="catalog-search">
              <Search size={16} />
              <input
                type="search"
                value={scholarships.q}
                onChange={(event) => setScholarships((current) => ({ ...current, q: event.target.value }))}
                onKeyDown={(event) => { if (event.key === 'Enter') loadTab('scholarships', 1, scholarships.q); }}
                placeholder="Search scholarships"
              />
            </label>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => loadTab('scholarships', 1, scholarships.q)}>Search</button>
            <button type="button" className="btn btn-primary btn-sm" onClick={openScholarshipCreate}><Plus size={14} /> New scholarship</button>
          </div>

          {scholarshipForm && (
            <form className="admin-form surface-card" onSubmit={saveScholarship}>
              <Field label="Scholarship name" span><input value={scholarshipForm.name} onChange={(e) => setScholarshipForm({ ...scholarshipForm, name: e.target.value })} required /></Field>
              <Field label="Provider"><input value={scholarshipForm.provider} onChange={(e) => setScholarshipForm({ ...scholarshipForm, provider: e.target.value })} required /></Field>
              <Field label="Amount (₹)"><input type="number" min="0" value={scholarshipForm.amount} onChange={(e) => setScholarshipForm({ ...scholarshipForm, amount: e.target.value })} /></Field>
              <Field label="Category">
                <select value={scholarshipForm.category} onChange={(e) => setScholarshipForm({ ...scholarshipForm, category: e.target.value })}>
                  {SCHOLARSHIP_CATEGORIES.map((value) => <option key={value} value={value}>{value}</option>)}
                </select>
              </Field>
              <Field label="Education level">
                <select value={scholarshipForm.educationLevel} onChange={(e) => setScholarshipForm({ ...scholarshipForm, educationLevel: e.target.value })}>
                  {SCHOLARSHIP_LEVELS.map((value) => <option key={value} value={value}>{value}</option>)}
                </select>
              </Field>
              <Field label="Stream">
                <select value={scholarshipForm.stream} onChange={(e) => setScholarshipForm({ ...scholarshipForm, stream: e.target.value })}>
                  {SCHOLARSHIP_STREAMS.map((value) => <option key={value} value={value}>{value}</option>)}
                </select>
              </Field>
              <Field label="Official URL"><input value={scholarshipForm.officialUrl} onChange={(e) => setScholarshipForm({ ...scholarshipForm, officialUrl: e.target.value })} /></Field>
              <Field label="Eligibility" span><textarea className="admin-textarea" value={scholarshipForm.eligibility} onChange={(e) => setScholarshipForm({ ...scholarshipForm, eligibility: e.target.value })} required /></Field>
              <Field label="Notes" span><textarea className="admin-textarea" value={scholarshipForm.notes} onChange={(e) => setScholarshipForm({ ...scholarshipForm, notes: e.target.value })} /></Field>
              <label className="budget-field span-2" style={{ flexDirection: 'row', alignItems: 'center' }}>
                <input type="checkbox" checked={scholarshipForm.isVerified} onChange={(e) => setScholarshipForm({ ...scholarshipForm, isVerified: e.target.checked })} />
                <span>Mark as verified</span>
              </label>
              <div className="admin-form-actions">
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => { setScholarshipForm(null); setEditingId(null); }}>
                  <X size={14} /> Cancel
                </button>
                <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
                  {saving ? <Loader2 size={14} className="spinning" /> : null}
                  {editingId ? 'Update scholarship' : 'Create scholarship'}
                </button>
              </div>
            </form>
          )}

          <div className="admin-table-wrap surface-card">
            <table className="admin-table">
              <thead><tr><th>Name</th><th>Provider</th><th>Level</th><th>Amount</th><th>Verified</th><th>Saved</th><th>Actions</th></tr></thead>
              <tbody>
                {scholarships.items.map((row) => (
                  <tr key={row.scholarshipId}>
                    <td>{row.name}</td>
                    <td>{row.provider}</td>
                    <td>{row.educationLevel}</td>
                    <td>{row.amount === null ? 'Variable' : `₹${Number(row.amount).toLocaleString('en-IN')}`}</td>
                    <td>{row.isVerified ? 'Yes' : 'Sample'}</td>
                    <td>{row.savedCount}</td>
                    <td>
                      <div className="catalog-card-actions">
                        <button type="button" className="catalog-icon-btn" onClick={() => openScholarshipEdit(row.scholarshipId)} aria-label="Edit scholarship"><Pencil size={14} /></button>
                        <button type="button" className="catalog-icon-btn" onClick={() => deleteScholarship(row)} aria-label="Delete scholarship"><Trash2 size={14} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <AdminPager data={scholarships} onPage={(page) => loadTab('scholarships', page, scholarships.q)} />
        </>
      )}

      {roadmapModal && (
        <div
          className="catalog-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={`Edit roadmap for ${roadmapModal.careerTitle}`}
          onClick={() => setRoadmapModal(null)}
        >
          <div className="catalog-modal-card admin-roadmap-modal" onClick={(event) => event.stopPropagation()}>
            <div className="catalog-modal-head">
              <div>
                <span className="section-kicker">Learning Roadmap</span>
                <h2>{roadmapModal.careerTitle}</h2>
              </div>
              <button type="button" className="catalog-icon-btn" onClick={() => setRoadmapModal(null)} aria-label="Close roadmap editor">
                <X size={16} />
              </button>
            </div>

            {roadmapModal.loading ? (
              <p className="detail-muted"><Loader2 size={14} className="spinning" /> Loading roadmap steps…</p>
            ) : (
              <form className="admin-roadmap-form" onSubmit={saveRoadmapModal}>
                <div className="admin-form">
                  <Field label="Roadmap title" span>
                    <input
                      value={roadmapModal.title}
                      onChange={(e) => setRoadmapModal((current) => ({ ...current, title: e.target.value }))}
                      required
                    />
                  </Field>
                  <Field label="Overview description" span>
                    <textarea
                      className="admin-textarea"
                      value={roadmapModal.description}
                      onChange={(e) => setRoadmapModal((current) => ({ ...current, description: e.target.value }))}
                    />
                  </Field>
                </div>

                <div className="admin-roadmap-steps-head">
                  <strong>Ordered steps ({roadmapModal.steps.length})</strong>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={addRoadmapStep}>
                    <Plus size={14} /> Add step
                  </button>
                </div>

                <div className="admin-roadmap-steps-list">
                  {roadmapModal.steps.map((step, index) => (
                    <div key={`step-${index}`} className="admin-roadmap-step-card">
                      <div className="admin-roadmap-step-head">
                        <span>Step {index + 1}</span>
                        <div className="catalog-card-actions">
                          <button
                            type="button"
                            className="catalog-icon-btn"
                            onClick={() => moveRoadmapStep(index, -1)}
                            disabled={index === 0}
                            aria-label="Move step up"
                          >
                            <ArrowUp size={13} />
                          </button>
                          <button
                            type="button"
                            className="catalog-icon-btn"
                            onClick={() => moveRoadmapStep(index, 1)}
                            disabled={index === roadmapModal.steps.length - 1}
                            aria-label="Move step down"
                          >
                            <ArrowDown size={13} />
                          </button>
                          <button
                            type="button"
                            className="catalog-icon-btn"
                            onClick={() => removeRoadmapStep(index)}
                            disabled={roadmapModal.steps.length <= 1}
                            aria-label="Remove step"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                      <div className="admin-form">
                        <Field label="Step title">
                          <input
                            value={step.title}
                            onChange={(e) => updateRoadmapStep(index, { title: e.target.value })}
                            required
                            minLength={3}
                          />
                        </Field>
                        <Field label="Duration (weeks)">
                          <input
                            type="number"
                            min="1"
                            max="104"
                            value={step.durationWeeks}
                            onChange={(e) => updateRoadmapStep(index, { durationWeeks: e.target.value })}
                            required
                          />
                        </Field>
                        <Field label="Description" span>
                          <textarea
                            className="admin-textarea"
                            value={step.description}
                            onChange={(e) => updateRoadmapStep(index, { description: e.target.value })}
                            required
                            minLength={5}
                          />
                        </Field>
                        <Field label="Suggested resource">
                          <input
                            value={step.resource}
                            onChange={(e) => updateRoadmapStep(index, { resource: e.target.value })}
                          />
                        </Field>
                        <Field label="Practical activity">
                          <input
                            value={step.activity}
                            onChange={(e) => updateRoadmapStep(index, { activity: e.target.value })}
                          />
                        </Field>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="admin-form-actions">
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => setRoadmapModal(null)}>
                    <X size={14} /> Cancel
                  </button>
                  <button type="submit" className="btn btn-primary btn-sm" disabled={roadmapModal.saving}>
                    {roadmapModal.saving ? <Loader2 size={14} className="spinning" /> : null}
                    Save roadmap
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </motion.div>
  );
}

function AdminPager({ data, onPage }) {
  if ((data.pages || 1) <= 1) return null;
  return (
    <div className="catalog-pagination">
      <button type="button" className="catalog-page-btn" onClick={() => onPage(Math.max(1, data.page - 1))} disabled={data.page <= 1}>Prev</button>
      <span className="catalog-result-count">Page {data.page} of {data.pages}</span>
      <button type="button" className="catalog-page-btn" onClick={() => onPage(Math.min(data.pages, data.page + 1))} disabled={data.page >= data.pages}>Next</button>
    </div>
  );
}
