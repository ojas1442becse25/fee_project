// AVENZA seed catalogue. All salary bands, fees, eligibility notes and
// college records are ILLUSTRATIVE demonstration data unless a record is
// explicitly marked verified. No live deadlines or placement statistics.

export const categories = [
  ['Technology', 'technology', 'Software engineering, product development and IT infrastructure.'],
  ['Artificial Intelligence', 'artificial-intelligence', 'Machine learning, generative AI and intelligent systems.'],
  ['Data Science', 'data-science', 'Statistics, analytics and data-driven decision making.'],
  ['Cyber Security', 'cyber-security', 'Defensive security, ethical hacking and risk governance.'],
  ['Engineering', 'engineering', 'Core engineering disciplines across physical systems.'],
  ['Medical', 'medical', 'Healthcare, allied health and public health practice.'],
  ['Law', 'law', 'Legal practice, policy and corporate compliance.'],
  ['Commerce', 'commerce', 'Accounting, audit, finance and taxation.'],
  ['Business', 'business', 'Management, strategy, marketing and entrepreneurship.'],
  ['Design', 'design', 'Product, visual and spatial design practice.'],
  ['Humanities', 'humanities', 'Social sciences, economics and community development.'],
  ['Psychology', 'psychology', 'Mental health, behaviour and counselling.'],
  ['Government Services', 'government-services', 'Public administration and uniformed services.'],
  ['Education', 'education', 'School teaching, curriculum and learning support.'],
  ['Media', 'media', 'Journalism, content and screen production.'],
];

export const streams = ['PCM', 'PCB', 'Commerce', 'Arts', 'Other'];

export const courses = [
  ['B.Tech Computer Science', 'UG', 4], ['B.Tech AI & Machine Learning', 'UG', 4],
  ['B.Tech Information Technology', 'UG', 4], ['B.Tech Electronics', 'UG', 4],
  ['B.Tech Mechanical', 'UG', 4], ['B.Tech Civil', 'UG', 4],
  ['B.Tech Chemical', 'UG', 4], ['B.Tech Aerospace', 'UG', 4],
  ['B.Tech Robotics', 'UG', 4], ['B.Sc Data Science', 'UG', 3],
  ['B.Sc Cyber Security', 'UG', 3], ['Bachelor of Computer Applications', 'UG', 3],
  ['Master of Computer Applications', 'PG', 2], ['MBBS', 'UG', 5.5],
  ['BDS', 'UG', 5], ['B.Pharm', 'UG', 4], ['B.Sc Nursing', 'UG', 4],
  ['Bachelor of Physiotherapy', 'UG', 4.5], ['B.Sc Medical Lab Technology', 'UG', 3],
  ['Master of Public Health', 'PG', 2], ['BBA', 'UG', 3], ['B.Com', 'UG', 3],
  ['Master of Business Administration', 'PG', 2], ['LLB', 'UG', 3],
  ['BA LLB (Integrated)', 'UG', 5], ['BA Psychology', 'UG', 3],
  ['MA Psychology', 'PG', 2], ['BA Economics', 'UG', 3],
  ['BA Journalism & Mass Communication', 'UG', 3], ['B.Des', 'UG', 4],
  ['M.Des', 'PG', 2], ['B.Arch', 'UG', 5], ['B.Ed', 'UG', 2],
  ['MA Education', 'PG', 2], ['BA Political Science', 'UG', 3],
  ['Master of Social Work', 'PG', 2], ['BFA Film & Video', 'UG', 3],
  ['Chartered Accountancy (ICAI)', 'Diploma', 4], ['Company Secretary (ICSI)', 'Diploma', 3],
  ['Actuarial Science Certification', 'Diploma', 3],
];

export const exams = [
  ['JEE Main', 'Joint Entrance Examination (Main)', 'https://jeemain.nta.nic.in', 'Class 12 with PCM is the typical eligibility route; verify the current information bulletin.', 'Gateway for undergraduate engineering admissions at participating institutions.'],
  ['JEE Advanced', 'Joint Entrance Examination (Advanced)', 'https://jeeadv.ac.in', 'Qualifying JEE Main is normally required; check the current eligibility rules.', 'Advanced engineering entrance used by the IITs.'],
  ['NEET UG', 'National Eligibility cum Entrance Test (Undergraduate)', 'https://neet.nta.nic.in', 'Class 12 with PCB for medical and allied health courses; verify current rules.', 'Single-window entrance for MBBS, BDS and several allied health programmes.'],
  ['CUET UG', 'Common University Entrance Test (Undergraduate)', 'https://cuet.nta.nic.in', 'Class 12 pass or appearing; subject combinations depend on the university.', 'Used by many central and participating universities for UG admissions.'],
  ['CLAT', 'Common Law Admission Test', 'https://consortiumofnlus.ac.in', 'Class 12 pass or appearing; check the current notification.', 'Entrance for integrated law programmes at participating NLUs.'],
  ['CAT', 'Common Admission Test', 'https://iimcat.ac.in', 'Bachelor degree with the minimum marks specified in the current notification.', 'Management entrance used by IIMs and other participating B-schools.'],
  ['GATE', 'Graduate Aptitude Test in Engineering', null, 'A bachelor degree in engineering/technology or an equivalent qualification.', 'PG engineering entrance and recruitment gateway; the organising institute rotates yearly.'],
  ['NMAT', 'NMAT by GMAC', 'https://www.mba.com/exams/nmat', 'Bachelor degree; verify the current attempt and eligibility rules.', 'Management entrance accepted by several private B-schools.'],
  ['XAT', 'Xavier Aptitude Test', 'https://xatonline.in', 'Bachelor degree; check the current notification for details.', 'Management entrance associated with XLRI and participating institutes.'],
  ['CMAT', 'Common Management Admission Test', 'https://cmat.nta.nic.in', 'Bachelor degree; verify the current information bulletin.', 'Management entrance for AICTE-approved institutions.'],
  ['UCEED', 'Undergraduate Common Entrance Examination for Design', 'https://uceed.iitb.ac.in', 'Class 12 in any stream (with specified subjects); check current rules.', 'Design entrance for IIT and participating design programmes.'],
  ['NID DAT', 'NID Design Aptitude Test', 'https://www.nid.edu', 'Class 12 for B.Des; bachelor degree for M.Des; verify current eligibility.', 'Design aptitude test conducted by the National Institute of Design.'],
  ['NIFT', 'NIFT Entrance Examination', 'https://www.nift.ac.in', 'Class 12 for UG programmes; check the current prospectus.', 'Entrance for fashion and design programmes at NIFT campuses.'],
  ['NATA', 'National Aptitude Test in Architecture', 'https://www.nata.in', 'Class 12 with Mathematics or a specified equivalent; verify current rules.', 'Aptitude test used for B.Arch admissions.'],
  ['UGC NET', 'University Grants Commission National Eligibility Test', 'https://ugcnet.nta.nic.in', 'Master degree with the minimum marks specified in the current notification.', 'Eligibility test for assistant professorship and research fellowships.'],
  ['CTET', 'Central Teacher Eligibility Test', 'https://ctet.nic.in', 'Qualification requirements differ for Paper I and Paper II; check the bulletin.', 'Eligibility test for teaching at central government schools.'],
  ['UPSC CSE', 'Civil Services Examination', 'https://upsc.gov.in', 'Bachelor degree in any discipline; age and attempt limits apply.', 'Recruitment examination for the Indian Administrative, Police and Foreign Services.'],
  ['NDA', 'National Defence Academy Examination', 'https://upsc.gov.in', 'Class 12 with specified subjects; age limits apply.', 'Entrance for officer training at the National Defence Academy.'],
  ['CA Foundation', 'Chartered Accountancy Foundation', 'https://www.icai.org', 'Class 12 pass with the registration requirements set by ICAI.', 'Entry level of the chartered accountancy pathway.'],
  ['CS Executive', 'Company Secretary Executive Programme', 'https://www.icsi.edu', 'Class 12 pass with ICSI registration requirements.', 'Intermediate stage of the company secretary pathway.'],
];

export const colleges = [
  ['Sample Institute of Technology, Pune', 'Maharashtra', 'Pune', 'Private', 140000, 220000, ['B.Tech Computer Science', 'B.Tech AI & Machine Learning', 'B.Tech Electronics'], ['JEE Main', 'CUET UG']],
  ['Demo National Institute of Engineering, Nagpur', 'Maharashtra', 'Nagpur', 'Government', 85000, 125000, ['B.Tech Mechanical', 'B.Tech Civil', 'B.Tech Computer Science'], ['JEE Main']],
  ['Sample College of Engineering, Bengaluru', 'Karnataka', 'Bengaluru', 'Private', 180000, 280000, ['B.Tech Computer Science', 'B.Tech Aerospace', 'B.Tech Robotics'], ['JEE Main', 'JEE Advanced']],
  ['Demo Institute of Medical Sciences, Chennai', 'Tamil Nadu', 'Chennai', 'Government', 60000, 110000, ['MBBS', 'B.Sc Nursing', 'B.Sc Medical Lab Technology'], ['NEET UG']],
  ['Sample Health Sciences University, Kochi', 'Kerala', 'Kochi', 'Deemed', 220000, 350000, ['MBBS', 'BDS', 'Bachelor of Physiotherapy'], ['NEET UG']],
  ['Demo College of Commerce, Mumbai', 'Maharashtra', 'Mumbai', 'Private', 45000, 90000, ['B.Com', 'BBA', 'Chartered Accountancy (ICAI)'], ['CUET UG', 'CA Foundation']],
  ['Sample Business School, Delhi', 'Delhi', 'New Delhi', 'Private', 250000, 420000, ['BBA', 'Master of Business Administration'], ['CUET UG', 'CAT']],
  ['Demo National Law University, Lucknow', 'Uttar Pradesh', 'Lucknow', 'Government', 120000, 180000, ['BA LLB (Integrated)', 'LLB'], ['CLAT']],
  ['Sample Law College, Ahmedabad', 'Gujarat', 'Ahmedabad', 'Private', 90000, 160000, ['BA LLB (Integrated)', 'LLB'], ['CLAT']],
  ['Demo Institute of Design, Ahmedabad', 'Gujarat', 'Ahmedabad', 'Autonomous', 160000, 260000, ['B.Des', 'M.Des'], ['UCEED', 'NID DAT']],
  ['Sample Design College, Bengaluru', 'Karnataka', 'Bengaluru', 'Private', 150000, 240000, ['B.Des', 'BFA Film & Video'], ['UCEED', 'NIFT']],
  ['Demo School of Psychology, Pune', 'Maharashtra', 'Pune', 'Private', 70000, 130000, ['BA Psychology', 'MA Psychology'], ['CUET UG']],
  ['Sample Arts & Science College, Kolkata', 'West Bengal', 'Kolkata', 'Government', 25000, 60000, ['BA Economics', 'BA Political Science', 'BA Journalism & Mass Communication'], ['CUET UG']],
  ['Demo Institute of Science, Hyderabad', 'Telangana', 'Hyderabad', 'Deemed', 95000, 170000, ['B.Sc Data Science', 'B.Sc Cyber Security', 'B.Tech AI & Machine Learning'], ['JEE Main', 'CUET UG']],
  ['Sample Computer Applications College, Jaipur', 'Rajasthan', 'Jaipur', 'Private', 60000, 110000, ['Bachelor of Computer Applications', 'Master of Computer Applications'], ['CUET UG']],
  ['Demo School of Education, Bhopal', 'Madhya Pradesh', 'Bhopal', 'Government', 30000, 55000, ['B.Ed', 'MA Education'], ['CUET UG', 'CTET']],
  ['Sample Media Institute, Noida', 'Uttar Pradesh', 'Noida', 'Private', 120000, 200000, ['BA Journalism & Mass Communication', 'BFA Film & Video'], ['CUET UG']],
  ['Demo College of Pharmacy, Chandigarh', 'Chandigarh', 'Chandigarh', 'Government', 50000, 95000, ['B.Pharm'], ['NEET UG', 'CUET UG']],
  ['Sample Architecture College, Hyderabad', 'Telangana', 'Hyderabad', 'Private', 130000, 210000, ['B.Arch'], ['NATA']],
  ['Demo Social Sciences Institute, Guwahati', 'Assam', 'Guwahati', 'Government', 28000, 65000, ['Master of Social Work', 'BA Political Science', 'MA Education'], ['CUET UG', 'UGC NET']],
];

export const scholarships = [
  ['National Scholarship Portal (NSP) — Sample Scheme', 'Government of India (NSP)', 'Need-based', 'UG', 'All', 'Illustrative entry; actual scheme eligibility must be checked on the official portal.', 50000, 1, 'https://scholarships.gov.in', 'Umbrella portal listing multiple government scholarship schemes.'],
  ['INSPIRE Scholarship — Sample Listing', 'Department of Science & Technology', 'Merit', 'UG', 'PCM', 'Illustrative listing for science students; verify the current scheme guidelines.', 80000, 1, 'https://online-inspire.gov.in', 'Scholarship for students pursuing basic sciences.'],
  ['AICTE Pragati Scholarship — Sample Listing', 'AICTE', 'Girls', 'UG', 'PCM', 'Illustrative listing for female students in AICTE-approved technical programmes.', 50000, 1, 'https://www.aicte-india.org', 'Support for girls in technical education.'],
  ['Sample Merit Scholarship for Engineering', 'Avenza Demo Foundation', 'Merit', 'UG', 'PCM', 'Demonstration record: 75%+ marks in Class 12 (illustrative).', 60000, 0, null, 'Demonstration scholarship created for the AVENZA demo.'],
  ['Sample Need-Based Grant for Medical Students', 'Avenza Demo Foundation', 'Need-based', 'UG', 'PCB', 'Demonstration record: family income below the illustrative threshold.', 90000, 0, null, 'Demonstration scholarship created for the AVENZA demo.'],
  ['Demo Women in Technology Award', 'Avenza Demo Foundation', 'Girls', 'UG', 'PCM', 'Demonstration record for female students in computing programmes.', 70000, 0, null, 'Demonstration scholarship created for the AVENZA demo.'],
  ['Sample Design Excellence Scholarship', 'Avenza Demo Foundation', 'Merit', 'UG', 'Arts', 'Demonstration record: portfolio review and academic performance.', 50000, 0, null, 'Demonstration scholarship created for the AVENZA demo.'],
  ['Demo Commerce Leaders Grant', 'Avenza Demo Foundation', 'Merit', 'UG', 'Commerce', 'Demonstration record for commerce and finance students.', 45000, 0, null, 'Demonstration scholarship created for the AVENZA demo.'],
  ['Sample Research Fellowship (PG)', 'Avenza Demo Foundation', 'Research', 'PG', 'All', 'Demonstration record for postgraduate research projects.', 100000, 0, null, 'Demonstration scholarship created for the AVENZA demo.'],
  ['Demo Minority Support Scheme', 'Avenza Demo Foundation', 'Minority', 'UG', 'All', 'Demonstration record; eligibility shown only for interface testing.', 40000, 0, null, 'Demonstration scholarship created for the AVENZA demo.'],
  ['Sample Sports Excellence Award', 'Avenza Demo Foundation', 'Sports', '12th', 'All', 'Demonstration record for state-level sports participation.', 30000, 0, null, 'Demonstration scholarship created for the AVENZA demo.'],
  ['Demo Doctoral Research Grant', 'Avenza Demo Foundation', 'Research', 'Doctoral', 'All', 'Demonstration record for doctoral research support.', 120000, 0, null, 'Demonstration scholarship created for the AVENZA demo.'],
  ['Sample Teacher Education Stipend', 'Avenza Demo Foundation', 'Need-based', 'UG', 'Arts', 'Demonstration record for students in teacher education programmes.', 35000, 0, null, 'Demonstration scholarship created for the AVENZA demo.'],
  ['Demo Journalism Fellowship', 'Avenza Demo Foundation', 'Merit', 'PG', 'Arts', 'Demonstration record for media and journalism projects.', 55000, 0, null, 'Demonstration scholarship created for the AVENZA demo.'],
  ['Sample Cyber Security Talent Grant', 'Avenza Demo Foundation', 'Merit', 'UG', 'PCM', 'Demonstration record for cyber security coursework and CTF participation.', 65000, 0, null, 'Demonstration scholarship created for the AVENZA demo.'],
  ['Demo Public Health Field Grant', 'Avenza Demo Foundation', 'Research', 'PG', 'PCB', 'Demonstration record for public health field projects.', 75000, 0, null, 'Demonstration scholarship created for the AVENZA demo.'],
];

const CATEGORY_DEFAULTS = {
  Technology: { streams: ['PCM'], exams: ['JEE Main', 'CUET UG'], courses: ['B.Tech Computer Science'], interests: ['Technology', 'Mathematics'] },
  'Artificial Intelligence': { streams: ['PCM'], exams: ['JEE Main'], courses: ['B.Tech AI & Machine Learning'], interests: ['Artificial Intelligence', 'Technology', 'Mathematics'] },
  'Data Science': { streams: ['PCM'], exams: ['JEE Main', 'CUET UG'], courses: ['B.Sc Data Science'], interests: ['Data Analysis', 'Mathematics'] },
  'Cyber Security': { streams: ['PCM'], exams: ['JEE Main'], courses: ['B.Sc Cyber Security'], interests: ['Cyber Security', 'Technology'] },
  Engineering: { streams: ['PCM'], exams: ['JEE Main'], courses: ['B.Tech Mechanical'], interests: ['Mathematics', 'Technology'] },
  Medical: { streams: ['PCB'], exams: ['NEET UG'], courses: ['MBBS'], interests: ['Medicine', 'Biology'] },
  Law: { streams: ['Arts', 'Commerce', 'Other'], exams: ['CLAT'], courses: ['BA LLB (Integrated)'], interests: ['Law', 'Communication'] },
  Commerce: { streams: ['Commerce'], exams: ['CA Foundation'], courses: ['B.Com'], interests: ['Finance', 'Business'] },
  Business: { streams: ['Commerce', 'Other'], exams: ['CAT', 'CUET UG'], courses: ['BBA'], interests: ['Business', 'Finance'] },
  Design: { streams: ['Arts', 'Other'], exams: ['UCEED', 'NID DAT'], courses: ['B.Des'], interests: ['Design', 'Creative Arts'] },
  Humanities: { streams: ['Arts'], exams: ['CUET UG'], courses: ['BA Economics'], interests: ['Government Services', 'Communication'] },
  Psychology: { streams: ['Arts', 'PCB'], exams: ['CUET UG'], courses: ['BA Psychology'], interests: ['Communication', 'Biology'] },
  'Government Services': { streams: ['Arts', 'Commerce', 'Other'], exams: ['UPSC CSE'], courses: ['BA Political Science'], interests: ['Government Services', 'Law'] },
  Education: { streams: ['Arts', 'Commerce', 'Other'], exams: ['CTET', 'CUET UG'], courses: ['B.Ed'], interests: ['Communication', 'Government Services'] },
  Media: { streams: ['Arts', 'Other'], exams: ['CUET UG'], courses: ['BA Journalism & Mass Communication'], interests: ['Communication', 'Creative Arts'] },
};

export const careers = [
  // Technology
  { slug: 'software-engineer', title: 'Software Engineer', cat: 'Technology', salary: [8, 25], growth: 'Very High', difficulty: 'Medium', marks: 70, skills: ['Programming', 'Problem Solving', 'Analytical Thinking', 'Teamwork'], tools: ['JavaScript', 'SQL', 'Git'], related: ['full-stack-developer', 'devops-engineer', 'qa-engineer'], desc: 'Design, build and maintain software systems, from application logic to deployment tooling.' },
  { slug: 'full-stack-developer', title: 'Full Stack Developer', cat: 'Technology', salary: [7, 22], growth: 'Very High', difficulty: 'Medium', marks: 65, interests: ['Technology', 'Design'], skills: ['Programming', 'Problem Solving', 'Creativity', 'Teamwork'], tools: ['React', 'Node.js', 'REST APIs'], related: ['software-engineer', 'mobile-app-developer', 'ui-ux-designer'], desc: 'Build both client-side interfaces and server-side services for web products.' },
  { slug: 'mobile-app-developer', title: 'Mobile App Developer', cat: 'Technology', salary: [6, 20], growth: 'High', difficulty: 'Medium', marks: 65, interests: ['Technology', 'Design'], skills: ['Programming', 'Problem Solving', 'Creativity'], tools: ['Kotlin', 'Swift', 'Flutter'], related: ['full-stack-developer', 'ui-ux-designer', 'qa-engineer'], desc: 'Create Android and iOS applications with attention to performance and usability.' },
  { slug: 'devops-engineer', title: 'DevOps Engineer', cat: 'Technology', salary: [8, 24], growth: 'Very High', difficulty: 'High', marks: 70, interests: ['Technology', 'Mathematics'], skills: ['Programming', 'Analytical Thinking', 'Problem Solving', 'Teamwork'], tools: ['Linux', 'Docker', 'Kubernetes', 'CI/CD'], related: ['cloud-architect', 'software-engineer', 'security-architect'], desc: 'Automate build, release and infrastructure workflows so teams can ship reliably.' },
  { slug: 'cloud-architect', title: 'Cloud Architect', cat: 'Technology', salary: [12, 35], growth: 'Very High', difficulty: 'High', marks: 75, interests: ['Technology', 'Data Analysis'], skills: ['Analytical Thinking', 'Problem Solving', 'Leadership', 'Communication'], tools: ['AWS/Azure', 'Networking', 'Terraform'], related: ['devops-engineer', 'security-architect', 'software-engineer'], desc: 'Design scalable, secure cloud environments and guide migration strategy.' },
  { slug: 'qa-engineer', title: 'QA / Test Engineer', cat: 'Technology', salary: [5, 14], growth: 'High', difficulty: 'Medium', marks: 60, interests: ['Technology', 'Data Analysis'], skills: ['Problem Solving', 'Analytical Thinking', 'Communication', 'Teamwork'], tools: ['Selenium', 'SQL', 'API testing'], related: ['software-engineer', 'full-stack-developer', 'data-analyst'], desc: 'Design test plans and automation that keep software reliable before release.' },
  { slug: 'game-developer', title: 'Game Developer', cat: 'Technology', salary: [6, 18], growth: 'High', difficulty: 'High', marks: 60, interests: ['Gaming', 'Technology', 'Design'], skills: ['Programming', 'Creativity', 'Problem Solving', 'Mathematics'], tools: ['Unity', 'C#', '3D mathematics'], related: ['ui-ux-designer', 'software-engineer', 'film-editor'], desc: 'Build gameplay systems, interactive worlds and performance-conscious game code.' },

  // AI
  { slug: 'ai-engineer', title: 'AI Engineer', cat: 'Artificial Intelligence', salary: [10, 30], growth: 'Very High', difficulty: 'High', marks: 75, skills: ['Programming', 'Mathematics', 'Analytical Thinking', 'Research', 'Problem Solving'], tools: ['Python', 'Machine Learning', 'Deep Learning'], related: ['machine-learning-engineer', 'data-scientist', 'nlp-engineer'], desc: 'Apply machine learning and AI models to build intelligent product features.' },
  { slug: 'machine-learning-engineer', title: 'Machine Learning Engineer', cat: 'Artificial Intelligence', salary: [10, 32], growth: 'Very High', difficulty: 'High', marks: 75, interests: ['Artificial Intelligence', 'Data Analysis', 'Mathematics'], skills: ['Programming', 'Mathematics', 'Research', 'Analytical Thinking'], tools: ['PyTorch', 'MLOps', 'Python'], related: ['ai-engineer', 'data-scientist', 'cloud-architect'], desc: 'Train, evaluate and deploy machine learning models at production scale.' },
  { slug: 'nlp-engineer', title: 'NLP Engineer', cat: 'Artificial Intelligence', salary: [10, 30], growth: 'Very High', difficulty: 'High', marks: 75, interests: ['Artificial Intelligence', 'Communication', 'Data Analysis'], skills: ['Programming', 'Research', 'Analytical Thinking', 'Communication'], tools: ['Transformers', 'Python', 'Linguistics'], related: ['ai-engineer', 'machine-learning-engineer', 'content-strategist'], desc: 'Build language models and text-processing systems for search, chat and analysis.' },

  // Data
  { slug: 'data-scientist', title: 'Data Scientist', cat: 'Data Science', salary: [9, 28], growth: 'Very High', difficulty: 'High', marks: 70, interests: ['Data Analysis', 'Mathematics', 'Artificial Intelligence'], skills: ['Mathematics', 'Analytical Thinking', 'Programming', 'Research'], tools: ['Python', 'SQL', 'Statistics'], related: ['data-analyst', 'machine-learning-engineer', 'business-intelligence-analyst'], desc: 'Turn messy data into models, experiments and decisions using statistics and code.' },
  { slug: 'data-analyst', title: 'Data Analyst', cat: 'Data Science', salary: [5, 15], growth: 'High', difficulty: 'Medium', marks: 60, interests: ['Data Analysis', 'Business', 'Mathematics'], skills: ['Analytical Thinking', 'Mathematics', 'Communication', 'Problem Solving'], tools: ['SQL', 'Excel', 'Power BI'], related: ['business-intelligence-analyst', 'data-scientist', 'financial-analyst'], desc: 'Answer business questions with clean dashboards, queries and clear reporting.' },
  { slug: 'business-intelligence-analyst', title: 'Business Intelligence Analyst', cat: 'Data Science', salary: [6, 18], growth: 'High', difficulty: 'Medium', marks: 60, interests: ['Data Analysis', 'Business', 'Finance'], skills: ['Analytical Thinking', 'Communication', 'Problem Solving', 'Mathematics'], tools: ['SQL', 'Power BI', 'Data modelling'], related: ['data-analyst', 'business-analyst', 'product-manager'], desc: 'Design reporting layers and metrics that guide operational and commercial decisions.' },

  // Cyber security
  { slug: 'cybersecurity-analyst', title: 'Cyber Security Analyst', cat: 'Cyber Security', salary: [6, 20], growth: 'Very High', difficulty: 'High', marks: 65, skills: ['Analytical Thinking', 'Problem Solving', 'Programming', 'Research'], tools: ['Networking', 'SIEM', 'Python'], related: ['ethical-hacker', 'security-architect', 'devops-engineer'], desc: 'Monitor threats, investigate incidents and harden organisational systems.' },
  { slug: 'ethical-hacker', title: 'Ethical Hacker / Pen Tester', cat: 'Cyber Security', salary: [7, 24], growth: 'Very High', difficulty: 'High', marks: 65, interests: ['Cyber Security', 'Technology', 'Gaming'], skills: ['Programming', 'Problem Solving', 'Creativity', 'Analytical Thinking'], tools: ['Penetration testing', 'Linux', 'Scripting'], related: ['cybersecurity-analyst', 'security-architect', 'software-engineer'], desc: 'Test systems for exploitable weaknesses and document remediation paths.' },
  { slug: 'security-architect', title: 'Security Architect', cat: 'Cyber Security', salary: [15, 40], growth: 'Very High', difficulty: 'High', marks: 75, interests: ['Cyber Security', 'Technology', 'Government Services'], skills: ['Leadership', 'Analytical Thinking', 'Communication', 'Problem Solving'], tools: ['Cloud security', 'IAM', 'Risk frameworks'], related: ['cloud-architect', 'cybersecurity-analyst', 'devops-engineer'], desc: 'Set security standards and design controls across products and infrastructure.' },

  // Engineering
  { slug: 'mechanical-engineer', title: 'Mechanical Engineer', cat: 'Engineering', salary: [4, 12], growth: 'Moderate', difficulty: 'Medium', marks: 60, skills: ['Mathematics', 'Problem Solving', 'Analytical Thinking', 'Teamwork'], tools: ['CAD', 'Thermodynamics', 'Manufacturing'], related: ['aerospace-engineer', 'robotics-engineer', 'civil-engineer'], desc: 'Design and improve machines, products and manufacturing processes.' },
  { slug: 'civil-engineer', title: 'Civil Engineer', cat: 'Engineering', salary: [4, 12], growth: 'High', difficulty: 'Medium', marks: 60, interests: ['Mathematics', 'Technology'], skills: ['Mathematics', 'Problem Solving', 'Teamwork', 'Leadership'], tools: ['AutoCAD', 'Structural analysis', 'Surveying'], related: ['architect', 'mechanical-engineer', 'operations-manager'], desc: 'Plan and deliver infrastructure such as buildings, transport and water systems.' },
  { slug: 'electrical-engineer', title: 'Electrical Engineer', cat: 'Engineering', salary: [4, 12], growth: 'High', difficulty: 'Medium', marks: 60, skills: ['Mathematics', 'Problem Solving', 'Analytical Thinking', 'Teamwork'], tools: ['Circuit design', 'Power systems', 'MATLAB'], related: ['electronics-engineer', 'robotics-engineer', 'mechanical-engineer'], desc: 'Work on power generation, distribution, control systems and electrical safety.' },
  { slug: 'electronics-engineer', title: 'Electronics Engineer', cat: 'Engineering', salary: [4, 14], growth: 'High', difficulty: 'Medium', marks: 60, interests: ['Technology', 'Mathematics'], skills: ['Mathematics', 'Programming', 'Problem Solving', 'Analytical Thinking'], tools: ['Embedded systems', 'VLSI', 'PCB design'], related: ['electrical-engineer', 'robotics-engineer', 'software-engineer'], desc: 'Design circuits, embedded systems and electronic products.' },
  { slug: 'chemical-engineer', title: 'Chemical Engineer', cat: 'Engineering', salary: [5, 15], growth: 'Moderate', difficulty: 'High', marks: 65, skills: ['Mathematics', 'Research', 'Problem Solving', 'Analytical Thinking'], tools: ['Process design', 'Thermodynamics', 'Simulation'], related: ['mechanical-engineer', 'public-health-specialist', 'operations-manager'], desc: 'Scale chemical processes safely for energy, materials and pharmaceuticals.' },
  { slug: 'aerospace-engineer', title: 'Aerospace Engineer', cat: 'Engineering', salary: [6, 20], growth: 'High', difficulty: 'High', marks: 70, interests: ['Mathematics', 'Technology', 'Design'], skills: ['Mathematics', 'Research', 'Problem Solving', 'Analytical Thinking'], tools: ['Aerodynamics', 'CAD', 'Simulation'], related: ['mechanical-engineer', 'robotics-engineer', 'electronics-engineer'], desc: 'Design aircraft, spacecraft and propulsion systems with strict safety constraints.' },
  { slug: 'robotics-engineer', title: 'Robotics Engineer', cat: 'Engineering', salary: [7, 22], growth: 'Very High', difficulty: 'High', marks: 70, interests: ['Technology', 'Mathematics', 'Artificial Intelligence'], skills: ['Programming', 'Mathematics', 'Problem Solving', 'Creativity'], tools: ['ROS', 'Control systems', 'Python'], related: ['machine-learning-engineer', 'electronics-engineer', 'mechanical-engineer'], desc: 'Integrate sensing, control and software to build autonomous machines.' },

  // Medical
  { slug: 'doctor', title: 'Doctor (MBBS)', cat: 'Medical', salary: [8, 30], growth: 'Very High', difficulty: 'High', marks: 75, duration: 5.5, interests: ['Medicine', 'Biology'], skills: ['Research', 'Communication', 'Problem Solving', 'Teamwork'], tools: ['Clinical diagnosis', 'Patient care', 'Medical ethics'], related: ['dentist', 'public-health-specialist', 'clinical-psychologist'], desc: 'Diagnose and treat patients, combining clinical reasoning with long-term care.' },
  { slug: 'dentist', title: 'Dentist', cat: 'Medical', salary: [6, 20], growth: 'High', difficulty: 'High', marks: 70, duration: 5, interests: ['Medicine', 'Biology'], skills: ['Problem Solving', 'Communication', 'Teamwork'], tools: ['Dental procedures', 'Radiology', 'Patient care'], related: ['doctor', 'physiotherapist', 'medical-lab-technologist'], desc: 'Provide oral healthcare, preventive dentistry and restorative treatment.' },
  { slug: 'pharmacist', title: 'Pharmacist', cat: 'Medical', salary: [4, 12], growth: 'High', difficulty: 'Medium', marks: 65, interests: ['Medicine', 'Biology'], skills: ['Research', 'Analytical Thinking', 'Communication'], tools: ['Pharmacology', 'Dispensing', 'Regulatory affairs'], related: ['medical-lab-technologist', 'doctor', 'public-health-specialist'], desc: 'Manage medicines, advise on safe use and support pharmaceutical research.' },
  { slug: 'nurse', title: 'Nurse', cat: 'Medical', salary: [3, 8], growth: 'High', difficulty: 'Medium', marks: 60, interests: ['Medicine', 'Biology'], skills: ['Communication', 'Teamwork', 'Leadership', 'Problem Solving'], tools: ['Patient care', 'Clinical procedures', 'Health records'], related: ['doctor', 'physiotherapist', 'public-health-specialist'], desc: 'Deliver frontline patient care and coordinate treatment with clinical teams.' },
  { slug: 'physiotherapist', title: 'Physiotherapist', cat: 'Medical', salary: [4, 10], growth: 'High', difficulty: 'Medium', marks: 60, interests: ['Medicine', 'Biology'], skills: ['Communication', 'Teamwork', 'Problem Solving'], tools: ['Rehabilitation', 'Movement science', 'Patient assessment'], related: ['nurse', 'doctor', 'psychologist'], desc: 'Help patients recover movement and manage pain through structured therapy.' },
  { slug: 'medical-lab-technologist', title: 'Medical Lab Technologist', cat: 'Medical', salary: [3, 8], growth: 'High', difficulty: 'Medium', marks: 55, interests: ['Biology', 'Medicine'], skills: ['Analytical Thinking', 'Research', 'Teamwork'], tools: ['Laboratory analysis', 'Quality control', 'Medical instruments'], related: ['pharmacist', 'doctor', 'data-analyst'], desc: 'Run diagnostic tests and maintain the accuracy of laboratory results.' },
  { slug: 'public-health-specialist', title: 'Public Health Specialist', cat: 'Medical', salary: [6, 15], growth: 'High', difficulty: 'Medium', marks: 65, interests: ['Medicine', 'Data Analysis', 'Government Services'], skills: ['Research', 'Communication', 'Leadership', 'Analytical Thinking'], tools: ['Epidemiology', 'Health policy', 'Data analysis'], related: ['doctor', 'social-worker', 'data-analyst'], desc: 'Design and evaluate programmes that improve population health outcomes.' },

  // Law
  { slug: 'lawyer', title: 'Lawyer', cat: 'Law', salary: [6, 25], growth: 'High', difficulty: 'High', marks: 65, skills: ['Communication', 'Research', 'Analytical Thinking', 'Problem Solving'], tools: ['Legal research', 'Drafting', 'Advocacy'], related: ['corporate-counsel', 'legal-analyst', 'ias-officer'], desc: 'Advise and represent clients on disputes, contracts and regulatory matters.' },
  { slug: 'corporate-counsel', title: 'Corporate Counsel', cat: 'Law', salary: [10, 30], growth: 'High', difficulty: 'High', marks: 70, interests: ['Law', 'Business', 'Finance'], skills: ['Analytical Thinking', 'Communication', 'Research', 'Leadership'], tools: ['Contract law', 'Compliance', 'Corporate governance'], related: ['lawyer', 'company-secretary', 'financial-analyst'], desc: 'Guide companies on contracts, compliance, governance and commercial risk.' },
  { slug: 'legal-analyst', title: 'Legal Analyst', cat: 'Law', salary: [5, 14], growth: 'High', difficulty: 'Medium', marks: 60, interests: ['Law', 'Data Analysis'], skills: ['Research', 'Analytical Thinking', 'Communication'], tools: ['Legal databases', 'Document review', 'Regulatory analysis'], related: ['lawyer', 'corporate-counsel', 'business-analyst'], desc: 'Research regulations and prepare structured legal analysis for decisions.' },

  // Commerce
  { slug: 'chartered-accountant', title: 'Chartered Accountant', cat: 'Commerce', salary: [8, 30], growth: 'Very High', difficulty: 'High', marks: 70, interests: ['Finance', 'Business', 'Mathematics'], skills: ['Mathematics', 'Analytical Thinking', 'Problem Solving', 'Communication'], tools: ['Financial reporting', 'Taxation', 'Audit'], related: ['auditor', 'financial-analyst', 'company-secretary'], desc: 'Audit, report and advise on financial statements, tax and business strategy.' },
  { slug: 'company-secretary', title: 'Company Secretary', cat: 'Commerce', salary: [6, 18], growth: 'High', difficulty: 'High', marks: 65, interests: ['Law', 'Business', 'Finance'], skills: ['Communication', 'Analytical Thinking', 'Leadership', 'Research'], tools: ['Corporate law', 'Governance', 'Compliance'], related: ['corporate-counsel', 'chartered-accountant', 'legal-analyst'], desc: 'Ensure companies meet legal, board and regulatory obligations.' },
  { slug: 'investment-banker', title: 'Investment Banker', cat: 'Commerce', salary: [12, 40], growth: 'Very High', difficulty: 'High', marks: 75, interests: ['Finance', 'Business', 'Mathematics'], skills: ['Mathematics', 'Analytical Thinking', 'Communication', 'Leadership'], tools: ['Valuation', 'Financial modelling', 'M&A'], related: ['financial-analyst', 'actuary', 'product-manager'], desc: 'Advise on capital raising, mergers and financial structuring.' },
  { slug: 'financial-analyst', title: 'Financial Analyst', cat: 'Commerce', salary: [6, 20], growth: 'High', difficulty: 'Medium', marks: 65, interests: ['Finance', 'Data Analysis', 'Business'], skills: ['Mathematics', 'Analytical Thinking', 'Communication'], tools: ['Excel modelling', 'Valuation', 'Reporting'], related: ['actuary', 'auditor', 'investment-banker'], desc: 'Analyse performance, build forecasts and support investment decisions.' },
  { slug: 'actuary', title: 'Actuary', cat: 'Commerce', salary: [10, 35], growth: 'Very High', difficulty: 'High', marks: 80, interests: ['Mathematics', 'Data Analysis', 'Finance'], skills: ['Mathematics', 'Analytical Thinking', 'Problem Solving', 'Research'], tools: ['Probability', 'Risk modelling', 'Actuarial exams'], related: ['financial-analyst', 'data-scientist', 'investment-banker'], desc: 'Quantify long-term risk for insurance, pensions and financial products.' },
  { slug: 'auditor', title: 'Auditor', cat: 'Commerce', salary: [6, 18], growth: 'High', difficulty: 'Medium', marks: 65, interests: ['Finance', 'Business'], skills: ['Analytical Thinking', 'Mathematics', 'Communication', 'Teamwork'], tools: ['Audit software', 'Internal controls', 'Compliance'], related: ['chartered-accountant', 'financial-analyst', 'company-secretary'], desc: 'Examine records and controls to verify financial accuracy and compliance.' },

  // Business
  { slug: 'business-analyst', title: 'Business Analyst', cat: 'Business', salary: [6, 18], growth: 'High', difficulty: 'Medium', marks: 60, interests: ['Business', 'Data Analysis'], skills: ['Analytical Thinking', 'Communication', 'Problem Solving', 'Teamwork'], tools: ['Requirement analysis', 'SQL', 'Process mapping'], related: ['data-analyst', 'product-manager', 'operations-manager'], desc: 'Translate business needs into requirements, process improvements and measurable outcomes.' },
  { slug: 'product-manager', title: 'Product Manager', cat: 'Business', salary: [10, 30], growth: 'High', difficulty: 'High', marks: 65, interests: ['Business', 'Technology', 'Design'], skills: ['Leadership', 'Communication', 'Analytical Thinking', 'Creativity'], tools: ['Roadmapping', 'User research', 'Analytics'], related: ['business-analyst', 'ui-ux-designer', 'marketing-manager'], desc: 'Set product direction and coordinate design, engineering and business teams.' },
  { slug: 'marketing-manager', title: 'Marketing Manager', cat: 'Business', salary: [7, 22], growth: 'High', difficulty: 'Medium', marks: 60, interests: ['Business', 'Communication', 'Creative Arts'], skills: ['Communication', 'Creativity', 'Leadership', 'Analytical Thinking'], tools: ['Campaign strategy', 'Analytics', 'Brand management'], related: ['content-strategist', 'product-manager', 'hr-manager'], desc: 'Plan campaigns and brand strategy backed by audience and performance data.' },
  { slug: 'hr-manager', title: 'HR Manager', cat: 'Business', salary: [6, 18], growth: 'High', difficulty: 'Medium', marks: 60, interests: ['Business', 'Communication', 'Government Services'], skills: ['Communication', 'Leadership', 'Teamwork', 'Problem Solving'], tools: ['Talent management', 'Employment law', 'HR analytics'], related: ['operations-manager', 'psychologist', 'education-consultant'], desc: 'Build people processes, hiring plans and workplace policy.' },
  { slug: 'operations-manager', title: 'Operations Manager', cat: 'Business', salary: [7, 20], growth: 'High', difficulty: 'Medium', marks: 60, interests: ['Business', 'Mathematics', 'Data Analysis'], skills: ['Leadership', 'Problem Solving', 'Analytical Thinking', 'Teamwork'], tools: ['Process improvement', 'Supply chain', 'Planning'], related: ['business-analyst', 'hr-manager', 'civil-engineer'], desc: 'Keep delivery efficient by improving processes, capacity and coordination.' },
  { slug: 'entrepreneur', title: 'Entrepreneur', cat: 'Business', salary: [5, 40], growth: 'High', difficulty: 'High', marks: 50, interests: ['Business', 'Technology', 'Design'], skills: ['Leadership', 'Creativity', 'Problem Solving', 'Communication'], tools: ['Business models', 'Fundraising', 'Product validation'], related: ['product-manager', 'marketing-manager', 'financial-analyst'], desc: 'Build and grow a venture by validating problems, customers and business models.' },

  // Design
  { slug: 'ui-ux-designer', title: 'UI/UX Designer', cat: 'Design', salary: [5, 18], growth: 'High', difficulty: 'Medium', marks: 55, interests: ['Design', 'Technology', 'Creative Arts'], skills: ['Creativity', 'Communication', 'Problem Solving', 'Research'], tools: ['Figma', 'Prototyping', 'User research'], related: ['product-designer', 'graphic-designer', 'product-manager'], desc: 'Design usable digital experiences through research, flows and interface systems.' },
  { slug: 'graphic-designer', title: 'Graphic Designer', cat: 'Design', salary: [3, 10], growth: 'Moderate', difficulty: 'Low', marks: 50, interests: ['Design', 'Creative Arts', 'Communication'], skills: ['Creativity', 'Communication', 'Teamwork'], tools: ['Adobe Creative Suite', 'Typography', 'Branding'], related: ['ui-ux-designer', 'content-strategist', 'film-editor'], desc: 'Create visual identities and communication assets across print and digital media.' },
  { slug: 'product-designer', title: 'Product Designer', cat: 'Design', salary: [7, 22], growth: 'High', difficulty: 'Medium', marks: 60, interests: ['Design', 'Technology', 'Business'], skills: ['Creativity', 'Problem Solving', 'Research', 'Communication'], tools: ['CAD', 'Prototyping', 'Design systems'], related: ['ui-ux-designer', 'product-manager', 'architect'], desc: 'Shape physical and digital products from concept through usability validation.' },
  { slug: 'architect', title: 'Architect', cat: 'Design', salary: [5, 20], growth: 'High', difficulty: 'High', marks: 60, duration: 5, interests: ['Design', 'Mathematics'], skills: ['Creativity', 'Mathematics', 'Problem Solving', 'Communication'], tools: ['AutoCAD', 'Building codes', '3D modelling'], related: ['civil-engineer', 'product-designer', 'ui-ux-designer'], desc: 'Design buildings and spaces balancing aesthetics, safety and regulation.' },

  // Humanities
  { slug: 'economist', title: 'Economist', cat: 'Humanities', salary: [8, 25], growth: 'High', difficulty: 'High', marks: 70, interests: ['Government Services', 'Business', 'Data Analysis'], skills: ['Mathematics', 'Analytical Thinking', 'Research', 'Communication'], tools: ['Econometrics', 'Policy analysis', 'Statistics'], related: ['financial-analyst', 'data-scientist', 'ias-officer'], desc: 'Analyse markets, policy and incentives to explain and forecast economic behaviour.' },
  { slug: 'social-worker', title: 'Social Worker', cat: 'Humanities', salary: [4, 10], growth: 'Moderate', difficulty: 'Medium', marks: 55, interests: ['Government Services', 'Communication', 'Medicine'], skills: ['Communication', 'Teamwork', 'Problem Solving', 'Leadership'], tools: ['Case management', 'Community outreach', 'Counselling'], related: ['psychologist', 'public-health-specialist', 'teacher'], desc: 'Support individuals and communities through counselling, programmes and advocacy.' },

  // Psychology
  { slug: 'psychologist', title: 'Psychologist', cat: 'Psychology', salary: [5, 15], growth: 'High', difficulty: 'Medium', marks: 60, interests: ['Communication', 'Biology', 'Medicine'], skills: ['Communication', 'Research', 'Problem Solving', 'Teamwork'], tools: ['Psychological assessment', 'Counselling', 'Research methods'], related: ['clinical-psychologist', 'social-worker', 'hr-manager'], desc: 'Study behaviour and provide assessment and counselling support.' },
  { slug: 'clinical-psychologist', title: 'Clinical Psychologist', cat: 'Psychology', salary: [6, 18], growth: 'High', difficulty: 'High', marks: 65, interests: ['Communication', 'Medicine', 'Biology'], skills: ['Communication', 'Research', 'Analytical Thinking', 'Teamwork'], tools: ['Clinical assessment', 'Therapy', 'Supervision'], related: ['psychologist', 'doctor', 'social-worker'], desc: 'Assess and treat mental health concerns using evidence-based therapy.' },

  // Government
  { slug: 'ias-officer', title: 'IAS Officer', cat: 'Government Services', salary: [10, 25], growth: 'High', difficulty: 'High', marks: 60, interests: ['Government Services', 'Law', 'Communication'], skills: ['Leadership', 'Communication', 'Analytical Thinking', 'Problem Solving'], tools: ['Public administration', 'Policy', 'Field governance'], related: ['defence-officer', 'lawyer', 'social-worker'], desc: 'Administer districts and public programmes within the civil services framework.' },
  { slug: 'defence-officer', title: 'Defence Officer', cat: 'Government Services', salary: [8, 20], growth: 'High', difficulty: 'High', marks: 60, interests: ['Government Services', 'Technology'], skills: ['Leadership', 'Teamwork', 'Problem Solving', 'Communication'], tools: ['Strategic planning', 'Operations', 'Physical training'], related: ['ias-officer', 'aerospace-engineer', 'cybersecurity-analyst'], desc: 'Lead teams in national defence roles requiring discipline and operational judgement.' },

  // Education
  { slug: 'teacher', title: 'School Teacher', cat: 'Education', salary: [4, 12], growth: 'Moderate', difficulty: 'Medium', marks: 55, interests: ['Communication', 'Government Services', 'Creative Arts'], skills: ['Communication', 'Leadership', 'Teamwork', 'Creativity'], tools: ['Lesson planning', 'Classroom assessment', 'Learning technology'], related: ['education-consultant', 'psychologist', 'content-strategist'], desc: 'Teach subject knowledge and learning skills to school students.' },
  { slug: 'education-consultant', title: 'Education Consultant', cat: 'Education', salary: [6, 16], growth: 'High', difficulty: 'Medium', marks: 60, interests: ['Communication', 'Business', 'Government Services'], skills: ['Communication', 'Analytical Thinking', 'Leadership', 'Creativity'], tools: ['Curriculum design', 'Programme evaluation', 'Training'], related: ['teacher', 'hr-manager', 'product-manager'], desc: 'Design curricula, learning programmes and institutional improvement plans.' },

  // Media
  { slug: 'journalist', title: 'Journalist', cat: 'Media', salary: [4, 12], growth: 'Moderate', difficulty: 'Medium', marks: 55, interests: ['Communication', 'Government Services', 'Creative Arts'], skills: ['Communication', 'Research', 'Creativity', 'Problem Solving'], tools: ['Reporting', 'Fact-checking', 'Media law'], related: ['content-strategist', 'film-editor', 'lawyer'], desc: 'Report verified stories and explain public issues to a wide audience.' },
  { slug: 'content-strategist', title: 'Content Strategist', cat: 'Media', salary: [5, 15], growth: 'High', difficulty: 'Medium', marks: 55, interests: ['Communication', 'Business', 'Creative Arts'], skills: ['Communication', 'Creativity', 'Analytical Thinking', 'Research'], tools: ['SEO', 'Editorial planning', 'Analytics'], related: ['marketing-manager', 'journalist', 'ui-ux-designer'], desc: 'Plan content that meets audience needs and business goals across channels.' },
  { slug: 'film-editor', title: 'Film / Video Editor', cat: 'Media', salary: [4, 15], growth: 'High', difficulty: 'Medium', marks: 50, interests: ['Communication', 'Creative Arts', 'Design'], skills: ['Creativity', 'Teamwork', 'Problem Solving', 'Communication'], tools: ['Premiere Pro', 'DaVinci Resolve', 'Story structure'], related: ['content-strategist', 'graphic-designer', 'game-developer'], desc: 'Assemble footage, sound and effects into a coherent final story.' },
];

// Category-specific roadmap templates. Steps are interpolated with the
// career's own data so every career gets a structured, ordered roadmap.
export const roadmapTemplates = {
  Technology: [
    ['Build programming foundations', 'Learn one language deeply, basic data structures and version control.', 'Language documentation and free CS50-style courses', 'Ship a small CLI or web utility', 6],
    ['Complete a computing degree', 'Pursue a relevant UG/PG programme while keeping a strong project portfolio.', 'University curriculum and official course pages', 'Maintain a public GitHub with 3 projects', 24],
    ['Learn the professional stack', 'Practise the tools listed for this role through guided projects.', 'Official tool documentation and sandbox accounts', 'Deploy one full application end to end', 12],
    ['Gain industry exposure', 'Apply for internships, open-source work or supervised freelance projects.', 'Internship portals and open-source issue trackers', 'Complete a 2-month internship or equivalent contribution', 8],
    ['Specialise and interview', 'Pick a domain, revise fundamentals and prepare a portfolio walkthrough.', 'Mock interviews and system-design notes', 'Apply to 15 relevant entry roles', 6],
  ],
  Engineering: [
    ['Master physics and mathematics', 'Build the Class 11-12 foundation required for engineering entrance routes.', 'NCERT and standard problem books', 'Solve previous-year entrance papers', 8],
    ['Complete an accredited engineering degree', 'Choose a branch aligned with the target role and maintain strong fundamentals.', 'University curriculum and lab manuals', 'Complete all core labs with a project log', 48],
    ['Develop applied engineering skills', 'Practise design tools, simulation and hands-on fabrication or coding.', 'Official software tutorials and lab resources', 'Build a working prototype in a team', 12],
    ['Complete an internship', 'Work with a firm, lab or campus team on a real engineering problem.', 'Internship portals and campus placement cell', 'Document the problem, design and outcome', 8],
    ['Prepare for entry roles', 'Revise core subjects, prepare a technical portfolio and practise interviews.', 'Company hiring pages and mock interviews', 'Apply to graduate engineer roles', 6],
  ],
  Medical: [
    ['Build the PCB foundation', 'Focus on biology, chemistry and physics with regular revision.', 'NCERT and state board textbooks', 'Complete a full syllabus revision cycle', 12],
    ['Clear the entrance requirement', 'Prepare for the relevant health-science entrance examination.', 'Official exam portal and information bulletin', 'Attempt full-length mock tests', 12],
    ['Complete the professional degree', 'Finish the degree with supervised clinical or laboratory training.', 'University curriculum and clinical postings', 'Maintain a reflective clinical log', 48],
    ['Complete internship or licensure', 'Finish the mandatory internship and understand registration requirements.', 'Regulatory council and hospital training office', 'Track internship competencies', 12],
    ['Choose a specialisation', 'Explore PG pathways or enter practice with supervised responsibility.', 'Official PG entrance information', 'Shadow two specialities before deciding', 8],
  ],
  Law: [
    ['Strengthen language and reasoning', 'Read widely, practise logical reasoning and build writing discipline.', 'Newspaper editorials and reasoning workbooks', 'Write weekly case summaries', 8],
    ['Clear a law entrance', 'Prepare for the relevant law entrance and understand the programme structure.', 'Official exam portal and sample papers', 'Take timed mock tests', 8],
    ['Complete the law degree', 'Study core subjects and participate in moot courts and internships.', 'University curriculum and law library', 'Complete two legal internships', 36],
    ['Build practice skills', 'Draft contracts, research precedent and observe proceedings.', 'Court observations and drafting exercises', 'Create a writing portfolio', 10],
    ['Enter practice or compliance', 'Choose litigation, corporate or policy work and pursue the required enrolment.', 'Bar council and employer requirements', 'Apply to chambers, firms or legal teams', 6],
  ],
  Commerce: [
    ['Build accounting fundamentals', 'Learn double-entry accounting, business law and quantitative methods.', 'ICAI/ICSI foundation material or B.Com curriculum', 'Prepare a full set of final accounts', 8],
    ['Start the professional pathway', 'Register for the relevant professional stage and plan study cycles.', 'Official institute portals', 'Create a study plan with mock-test dates', 12],
    ['Complete articleship or internship', 'Apply concepts in audit, tax or finance under supervision.', 'Firm articleship and internal training', 'Maintain a workpaper portfolio', 24],
    ['Clear advanced stages', 'Prepare for advanced taxation, audit, costing and strategy papers.', 'Institute study material and revision tests', 'Complete three full mock exams', 18],
    ['Choose a finance specialisation', 'Move into audit, tax, corporate finance or markets.', 'Professional network and job portals', 'Apply to relevant entry roles', 6],
  ],
  Business: [
    ['Learn business fundamentals', 'Study management, economics, accounting and communication.', 'BBA curriculum and case studies', 'Write a short market analysis', 8],
    ['Build analytical and people skills', 'Practise spreadsheet analysis, presentations and team projects.', 'Spreadsheet tutorials and public speaking clubs', 'Lead one team project', 8],
    ['Complete internships', 'Test marketing, operations, HR or product work in a real organisation.', 'Internship portals and campus placement cell', 'Document measurable outcomes', 8],
    ['Specialise through a PG or certification', 'Choose an MBA or a focused certification aligned with the target role.', 'Official programme pages and CAT/CUET prep', 'Shortlist 5 programmes', 12],
    ['Enter management roles', 'Prepare case interviews and a results-focused resume.', 'Company hiring pages and mock interviews', 'Apply to management trainee roles', 6],
  ],
  Design: [
    ['Build visual literacy', 'Study design principles, colour, typography and observation.', 'Design foundation books and museum visits', 'Create a 20-piece sketchbook', 6],
    ['Prepare a design portfolio', 'Complete guided projects that show process, not just final visuals.', 'Official design entrance syllabi', 'Publish 3 case studies', 10],
    ['Clear a design entrance', 'Prepare for the relevant design aptitude test and interview.', 'Official exam portal', 'Take timed studio tests', 6],
    ['Complete a design degree', 'Study the discipline with critiques, workshops and industry projects.', 'University curriculum and studio resources', 'Complete two live briefs', 36],
    ['Enter professional practice', 'Intern with a studio and build a focused portfolio.', 'Studio internships and portfolio reviews', 'Apply to junior design roles', 8],
  ],
  Humanities: [
    ['Read and write widely', 'Build a habit of reading, note-making and structured argument.', 'Newspapers, journals and core texts', 'Write a weekly analytical note', 8],
    ['Complete a social science degree', 'Study economics, political science or a related discipline.', 'University curriculum', 'Complete a small research paper', 36],
    ['Learn quantitative or field methods', 'Add statistics, interviews or archival methods appropriate to the role.', 'Open statistics courses and field guides', 'Run a small survey or case study', 10],
    ['Gain field experience', 'Intern with a research group, NGO, policy body or think tank.', 'Internship portals and faculty networks', 'Produce an internship report', 8],
    ['Choose a PG or entry pathway', 'Specialise through a master degree or enter research/policy work.', 'CUET/UGC NET and employer pages', 'Apply to 10 relevant roles or programmes', 6],
  ],
  Psychology: [
    ['Study behaviour foundations', 'Learn introductory psychology, research methods and statistics.', 'NCERT psychology and open courseware', 'Maintain a concepts journal', 8],
    ['Complete a psychology degree', 'Build theoretical grounding and supervised observation experience.', 'University curriculum and lab manuals', 'Complete a supervised listening practicum', 36],
    ['Develop assessment skills', 'Learn ethical interviewing, psychometrics and documentation.', 'Standard textbooks and supervised workshops', 'Practise mock interviews with feedback', 12],
    ['Complete supervised practice', 'Work under supervision in a clinic, school or community setting.', 'Clinical placements and professional bodies', 'Log supervised hours', 12],
    ['Specialise or register', 'Choose clinical, counselling, organisational or research psychology.', 'Official licensing and PG programme pages', 'Shortlist a PG and supervision plan', 8],
  ],
  'Government Services': [
    ['Build general studies foundations', 'Read history, polity, geography, economy and current affairs consistently.', 'NCERTs, standard newspapers and official syllabi', 'Maintain a current-affairs digest', 12],
    ['Complete a bachelor degree', 'Finish any recognised degree while preparing for the relevant examination.', 'University curriculum', 'Keep an academic and preparation log', 36],
    ['Clear the preliminary stage', 'Practise objective papers and revise the syllabus repeatedly.', 'Official exam portal and mock tests', 'Take 10 full-length mocks', 12],
    ['Prepare for mains and interview', 'Develop answer writing, essay skills and personality-test readiness.', 'Previous papers and mock interviews', 'Write 30 timed answers', 10],
    ['Join and specialise', 'Complete training and take up a functional role.', 'Training academy information', 'Build a public-service learning plan', 12],
  ],
  Education: [
    ['Build subject mastery', 'Strengthen the subject you intend to teach and basic pedagogy.', 'NCERT and subject textbooks', 'Teach a short peer lesson', 8],
    ['Complete a teaching qualification', 'Finish the relevant degree and teacher-education programme.', 'University and NCTE-recognised programme pages', 'Complete supervised teaching practice', 36],
    ['Clear the eligibility test', 'Prepare for CTET or the relevant state eligibility test.', 'Official exam portal', 'Take two mock papers', 8],
    ['Gain classroom experience', 'Work as a teaching assistant or tutor with structured feedback.', 'Schools and tutoring networks', 'Maintain a lesson-plan portfolio', 8],
    ['Specialise or move into EdTech', 'Choose a subject, grade band or learning-design pathway.', 'School hiring pages and EdTech roles', 'Apply to relevant teaching roles', 6],
  ],
  Media: [
    ['Read and produce consistently', 'Build writing, storytelling and media literacy habits.', 'Style guides and news publications', 'Publish 10 short pieces', 8],
    ['Complete a media degree', 'Study journalism, communication or screen production.', 'University curriculum and studio resources', 'Complete a student publication or film', 36],
    ['Learn production tools', 'Practise editing, camera, audio or analytics tools used by the role.', 'Official software tutorials', 'Produce a polished portfolio piece', 10],
    ['Complete a newsroom or studio internship', 'Work with an editorial or production team under deadline.', 'Media internships and campus media', 'Document published work', 8],
    ['Enter the industry', 'Build a portfolio, pitch stories and apply for entry roles.', 'Industry job boards and commissioning editors', 'Pitch three story ideas', 6],
  ],
};

export const demoUsers = [
  { id: 1, name: 'Ojas Demo', email: 'demo@avenza.test', password: 'Demo@123', hash: '$2b$12$b8GwcxLJDJ1GfHQTRd7E1eeQ4sS22Vz27l2nQS6V8T3LbmwfQ4YRW', role: 'student' },
  { id: 2, name: 'AVENZA Admin', email: 'admin@avenza.test', password: 'Admin@123', hash: '$2b$12$tgeHz25y2ltGvMbMeU2WUuP4uGnLtEAsV5re.ofi8QoarDnJsXdke', role: 'admin' },
  { id: 3, name: 'Second Student', email: 'second@avenza.test', password: 'Second@123', hash: '$2b$12$4kIQPRlTYX02Za0Z0UqwPu4h.yDZrW97FYYlGtKodU3myWcA7ZFea', role: 'student' },
];
