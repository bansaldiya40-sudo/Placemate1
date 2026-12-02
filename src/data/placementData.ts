export type ApplicationStatus = 'Open' | 'Closed';
export type JobType = 'Full-time' | 'Internship';
export type EventMode = 'Online' | 'On-Campus' | 'Hybrid';

export interface CompanyOpportunity {
  id: string;
  company: string;
  role: string;
  jobType: JobType;
  packageLpa: number;
  packageDisplay: string;
  minCgpa: number;
  location: string;
  deadline: string;
  deadlineIso: string;
  status: ApplicationStatus;
  department: string;
  eligiblePrograms?: string;
  selectionProcess: string[];
  prepFocus: string;
  requiredSkills?: string[];
  additionalNotes: string;
  description?: string;
}

export interface RecruitmentEvent {
  id: string;
  company: string;
  activity: string;
  date: string;
  dateIso: string;
  dayOfMonth: number;
  monthLabel: string;
  time: string;
  mode: EventMode;
  venueOrLink: string;
  isLink: boolean;
  notes: string;
}

export interface ResourceSection {
  id: string;
  number: string;
  title: string;
  summary: string;
  keyPoints: string[];
  checklist?: string[];
  tip: string;
}

/**
 * DEMONSTRATION DATA ONLY — NOT LIVE JOB LISTINGS
 * Matches the fictional sample companies provided for the PlaceMate interface.
 * When connected to Dialogflow Messenger, live queries will read directly from
 * your Google Sheets database via your existing Dialogflow ES webhook.
 */
export const DEMO_COMPANIES: CompanyOpportunity[] = [
  {
    id: 'technova',
    company: 'TechNova',
    role: 'Business Analyst',
    jobType: 'Full-time',
    packageLpa: 8.0,
    packageDisplay: '8.0 LPA',
    minCgpa: 7.0,
    location: 'Jaipur / Hybrid',
    deadline: '14 Dec 2026',
    deadlineIso: '2026-12-14',
    status: 'Open',
    department: 'Analytics & Strategy',
    selectionProcess: ['Online Aptitude Test', 'Case Study Discussion', 'Technical & HR Interview'],
    prepFocus:
      'Focus on SQL fundamentals, Excel/data interpretation, structured guesstimates, and business case frameworks.',
    additionalNotes: 'No active backlogs permitted. Open to final-year undergraduate and postgraduate students.',
  },
  {
    id: 'finedge',
    company: 'FinEdge',
    role: 'Product Management Intern',
    jobType: 'Internship',
    packageLpa: 6.0,
    packageDisplay: '6.0 LPA',
    minCgpa: 7.5,
    location: 'Bengaluru',
    deadline: '18 Dec 2026',
    deadlineIso: '2026-12-18',
    status: 'Open',
    department: 'Product & FinTech',
    selectionProcess: ['Resume Shortlist', 'Product Teardown Assignment', 'PM Panel Interview'],
    prepFocus:
      'Practice product sense questions, user journey mapping, prioritization metrics (KPIs), and FinTech trends.',
    additionalNotes: '6-month internship with Pre-Placement Offer (PPO) evaluation at 6.0 LPA equivalent.',
  },
  {
    id: 'marketpro',
    company: 'MarketPro',
    role: 'Marketing Associate',
    jobType: 'Full-time',
    packageLpa: 5.0,
    packageDisplay: '5.0 LPA',
    minCgpa: 6.5,
    location: 'Jaipur',
    deadline: '20 Dec 2026',
    deadlineIso: '2026-12-20',
    status: 'Open',
    department: 'Growth & Brand Marketing',
    selectionProcess: ['Group Discussion', 'Campaign Pitch Round', 'HR Interview'],
    prepFocus:
      'Prepare digital campaign case studies, consumer funnel fundamentals, and strong communication examples.',
    additionalNotes: 'Prior campus club or internship campaign portfolio is an advantage.',
  },
  {
    id: 'datasphere',
    company: 'DataSphere',
    role: 'Data Analyst',
    jobType: 'Full-time',
    packageLpa: 7.0,
    packageDisplay: '7.0 LPA',
    minCgpa: 7.0,
    location: 'Gurugram',
    deadline: '22 Dec 2026',
    deadlineIso: '2026-12-22',
    status: 'Open',
    department: 'Data Engineering & BI',
    selectionProcess: ['SQL & Python Assessment', 'Technical Interview', 'Managerial Round'],
    prepFocus:
      'Revise SQL joins and window functions, Python pandas basics, statistics, and dashboard storytelling.',
    additionalNotes: 'Candidates should carry 1–2 documented data project summaries to the interview.',
  },
  {
    id: 'brandworks',
    company: 'BrandWorks',
    role: 'Marketing Intern',
    jobType: 'Internship',
    packageLpa: 4.0,
    packageDisplay: '4.0 LPA',
    minCgpa: 6.0,
    location: 'Remote',
    deadline: '25 Nov 2026',
    deadlineIso: '2026-11-25',
    status: 'Closed',
    department: 'Content & Social Strategy',
    selectionProcess: ['Portfolio Review', 'Creative Task', 'Final Interview'],
    prepFocus:
      'Applications for this cycle have closed. Review creative brief structuring for future openings.',
    additionalNotes: 'Application window closed. Shortlisted candidates have been notified via the placement cell.',
  },
  {
    id: 'greengrid',
    company: 'GreenGrid',
    role: 'Business Development Associate',
    jobType: 'Full-time',
    packageLpa: 5.5,
    packageDisplay: '5.5 LPA',
    minCgpa: 6.0,
    location: 'Delhi',
    deadline: '24 Dec 2026',
    deadlineIso: '2026-12-24',
    status: 'Open',
    department: 'CleanTech Partnerships',
    selectionProcess: ['Pre-Placement Talk', 'Roleplay & Pitch Round', 'Leadership Interview'],
    prepFocus:
      'Practice consultative B2B pitching, objection handling, and awareness of India’s clean energy sector.',
    additionalNotes: 'Strong verbal communication and willingness to engage with enterprise clients required.',
  },
  {
    id: 'cloudnine',
    company: 'CloudNine',
    role: 'Customer Success Intern',
    jobType: 'Internship',
    packageLpa: 3.8,
    packageDisplay: '3.8 LPA',
    minCgpa: 6.5,
    location: 'Pune',
    deadline: '28 Dec 2026',
    deadlineIso: '2026-12-28',
    status: 'Open',
    department: 'SaaS Client Operations',
    selectionProcess: ['Communication Screening', 'Scenario Assessment', 'Team Interview'],
    prepFocus:
      'Prepare SaaS onboarding concepts, client empathy scenarios, and problem-solving under deadlines.',
    additionalNotes: 'Structured mentorship programme with full-time conversion opportunity.',
  },
];

/**
 * DEMONSTRATION RECRUITMENT SCHEDULE — NOT LIVE CAMPUS DATES
 */
export const DEMO_SCHEDULE: RecruitmentEvent[] = [
  {
    id: 'evt-technova-aptitude',
    company: 'TechNova',
    activity: 'Online Aptitude & Analytical Test',
    date: '16 Dec 2026',
    dateIso: '2026-12-16',
    dayOfMonth: 16,
    monthLabel: 'Dec 2026',
    time: '10:00 AM – 11:30 AM',
    mode: 'Online',
    venueOrLink: 'https://assessments.campus-demo.edu/technova-aptitude',
    isLink: true,
    notes: 'Login 15 minutes early with university roll number and webcam enabled.',
  },
  {
    id: 'evt-technova-interview',
    company: 'TechNova',
    activity: 'Case Study & Panel Interviews',
    date: '18 Dec 2026',
    dateIso: '2026-12-18',
    dayOfMonth: 18,
    monthLabel: 'Dec 2026',
    time: '09:30 AM – 04:00 PM',
    mode: 'Hybrid',
    venueOrLink: 'Placement Seminar Hall B / Virtual Breakout Rooms',
    isLink: false,
    notes: 'Shortlisted aptitude test candidates only. Bring two printed resume copies.',
  },
  {
    id: 'evt-finedge-ppt',
    company: 'FinEdge',
    activity: 'Pre-Placement Talk & Product Q&A',
    date: '19 Dec 2026',
    dateIso: '2026-12-19',
    dayOfMonth: 19,
    monthLabel: 'Dec 2026',
    time: '03:00 PM – 04:15 PM',
    mode: 'Online',
    venueOrLink: 'https://meet.campus-demo.edu/finedge-ppt',
    isLink: true,
    notes: 'Mandatory for registered FinEdge applicants; attendance is recorded.',
  },
  {
    id: 'evt-marketpro-gd',
    company: 'MarketPro',
    activity: 'Group Discussion & Campaign Pitch',
    date: '21 Dec 2026',
    dateIso: '2026-12-21',
    dayOfMonth: 21,
    monthLabel: 'Dec 2026',
    time: '11:00 AM – 02:30 PM',
    mode: 'On-Campus',
    venueOrLink: 'Management Block, Auditorium 2',
    isLink: false,
    notes: 'Formal business attire required. Carry university ID card.',
  },
  {
    id: 'evt-datasphere-test',
    company: 'DataSphere',
    activity: 'SQL & Python Technical Assessment',
    date: '23 Dec 2026',
    dateIso: '2026-12-23',
    dayOfMonth: 23,
    monthLabel: 'Dec 2026',
    time: '02:00 PM – 03:30 PM',
    mode: 'Online',
    venueOrLink: 'https://assessments.campus-demo.edu/datasphere-sql',
    isLink: true,
    notes: 'Proctored browser test; external IDEs and mobile devices are not permitted.',
  },
  {
    id: 'evt-greengrid-drive',
    company: 'GreenGrid',
    activity: 'Pre-Placement Talk & Pitch Interviews',
    date: '26 Dec 2026',
    dateIso: '2026-12-26',
    dayOfMonth: 26,
    monthLabel: 'Dec 2026',
    time: '10:30 AM – 03:30 PM',
    mode: 'On-Campus',
    venueOrLink: 'Career Development Centre, Room 104',
    isLink: false,
    notes: 'Bring complete academic document folder for verification.',
  },
  {
    id: 'evt-cloudnine-screen',
    company: 'CloudNine',
    activity: 'Communication Screening & Team Interview',
    date: '29 Dec 2026',
    dateIso: '2026-12-29',
    dayOfMonth: 29,
    monthLabel: 'Dec 2026',
    time: '11:30 AM – 01:30 PM',
    mode: 'Online',
    venueOrLink: 'https://meet.campus-demo.edu/cloudnine-interviews',
    isLink: true,
    notes: 'Ensure a quiet room, stable internet connection, and working headset.',
  },
];

export const PLACEMENT_RESOURCES: ResourceSection[] = [
  {
    id: 'registration',
    number: '01',
    title: 'Placement Registration',
    summary:
      'Complete your official campus placement registration before applying to any visiting company drive.',
    keyPoints: [
      'Register through the University Training & Placement Portal using your official student email ID before the semester deadline.',
      'Verify your academic profile: 10th, 12th, current semester CGPA, programme, and active backlog status must match university records.',
      'Upload your approved one-page resume in PDF format and sign the annual Student Placement Undertaking.',
      'Attend the mandatory Placement Orientation Session to activate your application privileges for campus drives.',
    ],
    tip: 'Double-check your CGPA and contact phone number right after registration—mismatching details can lead to automatic disqualification during verification.',
  },
  {
    id: 'resume',
    number: '02',
    title: 'Resume Requirements',
    summary:
      'Follow the standard university resume format so recruiters can scan your achievements quickly and fairly.',
    keyPoints: [
      'Keep your resume strictly to one page unless you have substantial prior full-time experience or research publications.',
      'Export as a clean, text-selectable PDF named clearly (e.g., FirstName_LastName_RollNo_Resume.pdf) under 1 MB.',
      'Lead with Education, Academic Projects, Internships, and quantifiable outcomes (metrics, tools used, impact delivered).',
      'Avoid decorative graphics, multi-column text boxes that break ATS parsers, spelling errors, or unverified claims.',
    ],
    tip: 'Tailor the project bullet points toward the target role—for example, highlight SQL and dashboards for DataSphere or campaign metrics for MarketPro.',
  },
  {
    id: 'documents',
    number: '03',
    title: 'Interview Documents',
    summary:
      'Carry an organised physical folder for on-campus rounds and keep scanned PDFs ready for virtual interviews.',
    keyPoints: [
      'Valid University Student ID Card and one government-issued photo ID (Aadhaar, PAN, or Passport).',
      'At least 3 crisp printed copies of your latest updated resume.',
      'Self-attested photocopies and originals (for verification) of 10th, 12th, and all available semester mark sheets.',
      'Two recent passport-size photographs in formal attire, plus internship or certification letters mentioned on your resume.',
    ],
    checklist: [
      'University ID Card & Government Photo ID',
      '3 Printed Copies of Updated Resume',
      '10th, 12th & Semester Mark Sheets (Copies + Originals)',
      '2 Passport-Size Formal Photographs',
      'Internship & Skill Certificates Referenced on Resume',
    ],
    tip: 'Keep a single merged PDF of all documents saved offline on your laptop and Google Drive for instant sharing during online HR rounds.',
  },
  {
    id: 'assessment',
    number: '04',
    title: 'Online Assessment Guidelines',
    summary:
      'Prepare your environment and device in advance to avoid technical interruptions during proctored tests.',
    keyPoints: [
      'Use a laptop or desktop with the latest Chrome/Edge browser; mobile phones and tablets are generally unsupported.',
      'Test your webcam, microphone, and stable broadband connection at least 30 minutes before the scheduled start time.',
      'Sit in a well-lit, quiet space with a plain background and close all extra tabs, messaging apps, and browser extensions.',
      'Never switch browser tabs, copy external answers, or use unauthorised devices—AI proctoring flags result in immediate disqualification.',
    ],
    tip: 'Keep a pen, blank rough sheets, and a bottle of water on your desk before clicking Start Test so you never need to leave camera view.',
  },
  {
    id: 'policies',
    number: '05',
    title: 'Placement Policies',
    summary:
      'Understand the code of conduct, attendance expectations, and offer acceptance rules governing campus placements.',
    keyPoints: [
      'Attendance at Pre-Placement Talks (PPTs) is mandatory for students who register for a company’s recruitment process.',
      'Once shortlisted for an aptitude test or interview round, absenting without prior Placement Cell approval may incur a drive suspension.',
      'Formal business attire is compulsory for all on-campus and video interview sessions.',
      'All communication with company recruiters must go through the Training & Placement Office; direct personal follow-ups are discouraged.',
    ],
    tip: 'Read each drive’s specific job description and bond/location terms before applying—withdrawing after receiving an offer is against university policy.',
  },
  {
    id: 'multiple-applications',
    number: '06',
    title: 'Multiple Company Applications',
    summary:
      'Know how applying across multiple drives and dream-offer upgrades work under standard campus rules.',
    keyPoints: [
      'Students may apply to multiple open companies simultaneously as long as they satisfy each company’s individual eligibility criteria.',
      'Standard One-Student-One-Offer policy applies once a full-time offer is formally accepted, ensuring fair opportunities across the batch.',
      'Dream Offer Upgrade: Students holding a standard offer may be permitted to apply for higher-tier drives (typically 1.5x+ package or as notified by the Placement Cell).',
      'Internship offers without a mandatory lock-in generally allow students to sit for full-time drives unless converted into an accepted PPO.',
    ],
    tip: 'Check overlapping test schedules before registering for multiple drives on the same day, and inform your coordinator early if conflicts occur.',
  },
];

export const SUGGESTED_CHAT_QUESTIONS = [
  'Which companies are currently hiring?',
  'Am I eligible for FinEdge with 7.2 CGPA?',
  'When is the TechNova aptitude test?',
  'What documents should I carry for an interview?',
  'How should I prepare for a TechNova interview?',
  'How do I register for placements?',
] as const;
