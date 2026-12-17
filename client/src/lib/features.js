import {
  Brain, Briefcase, Code2, Compass, FileText, FolderGit2, Handshake, History,
  Home, LayoutDashboard, MessageSquareMore, Mic, ShieldCheck, Sparkles, User,
} from 'lucide-react'

/**
 * The single source of truth for every feature in the product.
 *
 * The desktop mega-menu, mobile bottom sheet, dashboard hub, guest guide,
 * compare table, command palette and recommendation engine all read from this
 * array. Adding a feature later is a one-line change here.
 *
 * status: 'ready' | 'new' | 'beta' | 'coming-soon'
 * category: 'technical' | 'behavioral' | 'coding' | 'practice'
 * inHub: false keeps utility pages out of the 8-card guide grid while still
 * making them available through the Practice menu.
 */
export const FEATURES = [
  {
    id: 'technical-test',
    name: 'Technical Test',
    icon: FileText,
    color: 'violet',
    route: '/upload',
    format: 'test',
    category: 'technical',
    status: 'new',
    badge: 'New',
    menus: ['interviews'],
    inHub: true,
    description: 'A resume-based test with MCQ, true/false, fill-in, short answer and code-output questions.',
    bestFor: 'A realistic screening round built from your own CV.',
    duration: '15–25 min',
    aiCost: 8,
    steps: [
      'Upload or reuse your saved resume.',
      'Pick the stacks, level and question mix.',
      'Answer timed or untimed questions.',
      'Review scores, skill proofs and a study plan.',
    ],
    reportIncludes: ['Score by skill and difficulty', 'Resume Proof labels for selected skills', 'Explanations and study links'],
    tips: ['Use a text-based PDF or DOCX.', 'Start with 10 questions for a quick baseline.'],
    guide: {
      summary: 'A resume-based technical screening round. Upload your CV, confirm the skills we detect, then answer timed or untimed questions built around those technologies and your chosen level.',
      whoFor: 'Best for candidates preparing for a technical screening or knowledge round, or anyone who wants a quick baseline of their strengths and weak areas.',
      steps: [
        'Upload a resume as PDF or DOCX (max 5 MB), or reuse your saved resume.',
        'Review the detected skills and choose the technologies to be tested.',
        'Choose your level, 10, 15 or 20 questions, question types, difficulty mix and whether to use a timer.',
        'Take the test. Correct answers appear only after you submit.',
        'Get your report with scores, strengths, weak areas and an improvement plan.',
      ],
      reportIncludes: [
        'Overall score and accuracy',
        'Scores by technology',
        'Difficulty and question-type breakdown',
        'Time taken',
        'Strengths and weak areas',
        'Improvement plan',
        'Badges',
        'Resume Proof labels for selected skills (optional)',
      ],
      rules: [
        'Question types are multiple choice, true/false, fill-in, short answer and code output.',
        'Short answers are graded by AI.',
        'Correct answers appear only after you submit the test.',
        'Resumes must be PDF or DOCX and no larger than 5 MB.',
        'Resume Proof is optional and adds 2–3 depth questions per chosen skill matched to your resume.',
        'Resume Proof labels are practice signals, not an official ATS score or hiring guarantee.',
      ],
      tips: [
        'Use a text-based PDF or DOCX for reliable parsing.',
        'Start with 10 questions for a quick baseline, then use 15 or 20 for a deeper round.',
        'Review the detected skills before generating questions.',
      ],
      notes: [
        'Requires a MockAI account and a resume (uploaded now or saved earlier).',
        'A timed test auto-submits when the timer reaches zero.',
        'Objective answers are graded automatically; short answers use AI grading.',
        'Resume Proof labels cover only the skills you choose to prove and are practice signals, not an official ATS score.',
      ],
      requirements: { resume: true, microphone: false, sandbox: false },
      faqs: [
        { q: 'Do I need to upload my resume again for every test?', a: 'No. You can reuse your saved resume, and you can review the detected skills before the test is generated.' },
        { q: 'When can I see the correct answers?', a: 'Only after you submit the test. Answers are never sent to the browser before submission.' },
      ],
      preview: {
        kind: 'choice',
        label: 'Sample question — static demo',
        prompt: 'Which React hook synchronizes a component with an external system?',
        options: ['useEffect', 'useMemo', 'useRef', 'useContext'],
        answer: 0,
        note: 'Sample only. Nothing is saved or scored here.',
      },
    },
    prefill: { level: 'junior', questionCount: 10 },
  },
  {
    id: 'practice-mistakes',
    name: 'Practice My Mistakes',
    icon: Brain,
    color: 'lime',
    route: '/practice',
    format: 'review',
    category: 'practice',
    status: 'ready',
    badge: null,
    menus: ['interviews', 'practice'],
    inHub: true,
    description: 'Wrong, unanswered and flagged questions return on a 1, 3 and 7 day review schedule.',
    bestFor: 'Turning repeated mistakes into remembered answers.',
    duration: '5–10 min',
    aiCost: 2,
    steps: [
      'Finish an interview so mistakes are collected.',
      'Open the due queue for today.',
      'Answer again and read the explanation.',
      'Come back as the 1/3/7 day schedule advances.',
    ],
    reportIncludes: ['Due-today queue', 'Learned count', 'Progress history'],
    tips: ['Clear due reviews before starting a new test.', 'Review weak technologies first.'],
    guide: {
      summary: 'A spaced-review queue for questions you get wrong, leave unanswered or flag in a finished test. Each mistake comes back on a 1-day and 3-day schedule, then becomes learned after two correct reviews in a row, with one final refresher 7 days later.',
      whoFor: 'Best for candidates who have finished at least one test and want to turn repeated mistakes into remembered answers.',
      steps: [
        'Finish a test so wrong, unanswered and flagged questions are saved automatically.',
        'Open Practice My Mistakes to see what is due today, with filters by technology and difficulty.',
        'Answer a due question; the explanation is shown only after you answer.',
        'Questions return after 1 day, then 3 days. Two correct reviews in a row mark the item learned.',
        'Learn an item and it returns for one final refresher 7 days later. A wrong answer resets it to 1 day.',
      ],
      reportIncludes: [
        'Due today',
        'Upcoming reviews',
        'Learned items',
        'Filters by technology and difficulty',
        'Explanation after you answer',
      ],
      rules: [
        'Wrong, unanswered and flagged questions from a finished test are saved automatically.',
        'Review intervals are 1 day, then 3 days; two correct reviews in a row mark the item learned.',
        'Learned items get one final refresher 7 days later.',
        'A wrong answer resets the item to 1 day.',
        'Dates use India Standard Time (Asia/Kolkata).',
      ],
      tips: [
        'Clear due reviews before starting a new test.',
        'Filter by one technology when you want a focused session.',
        'Read the explanation after every attempt so each review is active recall.',
      ],
      notes: [
        'Dates and due queues use India Standard Time (Asia/Kolkata).',
        'Requires a finished test in your account; explanations stay hidden until you answer.',
      ],
      requirements: { resume: false, microphone: false, sandbox: false },
      faqs: [
        { q: 'When does a mistake become learned?', a: 'After two correct reviews in a row: the item moves to a 3-day interval after the first correct review and becomes learned after the second, with a final refresher 7 days later.' },
        { q: 'What happens if I get a review wrong?', a: 'The schedule resets to 1 day so you see the question again sooner.' },
      ],
      preview: {
        kind: 'timeline',
        label: 'Review path — static demo',
        items: [
          { label: 'Wrong answer', detail: 'Saved automatically when a test finishes.' },
          { label: '1 day', detail: 'First review; explanation shown after you answer.' },
          { label: '3 days', detail: 'A correct review moves the item to 3 days.' },
          { label: 'Learned', detail: 'Two correct reviews in a row mark it learned.' },
          { label: '7-day refresher', detail: 'One final check; a wrong answer resets to 1 day.' },
        ],
      },
    },
    prefill: {},
  },
  {
    id: 'jd-interview',
    name: 'Job Description Interview',
    icon: Briefcase,
    color: 'cyan',
    route: '/jd-interview',
    format: 'test',
    category: 'technical',
    status: 'new',
    badge: 'New',
    menus: ['interviews'],
    inHub: true,
    description: 'Paste a job post, see matched and missing skills, then take a test weighted to the role.',
    bestFor: 'Targeting one specific job application.',
    duration: '20–30 min',
    aiCost: 10,
    steps: [
      'Paste the job description and add your resume.',
      'Review matched, partial and missing skills.',
      'Generate a test weighted toward the role.',
      'Read the readiness report before applying.',
    ],
    reportIncludes: ['Skill match estimate', 'Score on a test weighted toward the job requirements', 'Readiness verdict'],
    tips: ['Paste the full posting, not just the title.', 'Treat match percentages as estimates.'],
    guide: {
      summary: 'A job-specific interview built around a real job post. Paste the role, add or reuse your resume, check matched, partial and missing skills, then take a test with questions weighted toward the job requirements.',
      whoFor: 'Best for candidates preparing for one specific role or application who want to know which requirements they can evidence and which gaps to study first.',
      steps: [
        'Paste the job post. Very short or unrelated text is rejected.',
        'Upload a resume or reuse your saved resume.',
        'Review and edit the extracted role, level and skills.',
        'See matched, partial and missing skills, then take a test with questions weighted toward the job requirements.',
        'Read your readiness per skill and what to study first.',
      ],
      reportIncludes: [
        'Readiness per skill',
        'What to study first',
        'Matched, partial and missing skill overview',
        'Interview score on a role-focused test',
      ],
      rules: [
        'The skill match is an estimate, not an official ATS score.',
        'Very short or unrelated job description text is rejected.',
        'Review and edit the extracted role, level and skills before generating the test.',
      ],
      tips: [
        'Paste the full job posting, not only the job title.',
        'Treat match percentages as guidance, not a hiring prediction.',
        'Edit extracted skills if the parser missed or misread a requirement.',
      ],
      notes: [
        'The match is an estimate, not an official ATS score.',
        'Requires a job description and a resume (uploaded or saved).',
      ],
      requirements: { resume: true, microphone: false, sandbox: false },
      faqs: [
        { q: 'Is this an official ATS score?', a: 'No. The matched, partial and missing labels are an estimate based on your resume text and the job description wording.' },
        { q: 'Why was my job description rejected?', a: 'Very short or unrelated text cannot be analyzed as a job post. Paste the full posting including responsibilities and requirements.' },
      ],
      preview: {
        kind: 'tags',
        label: 'Sample skill match — static demo',
        items: [
          { label: 'React', tone: 'lime', detail: 'Matched — found in both resume and job post.' },
          { label: 'SQL', tone: 'amber', detail: 'Partial — mentioned, but evidence is thin.' },
          { label: 'Docker', tone: 'rose', detail: 'Missing — required by the role, not found in your resume.' },
        ],
      },
    },
    prefill: {},
  },
  {
    id: 'project-deepdive',
    name: 'Project Deep-dive',
    icon: FolderGit2,
    color: 'magenta',
    route: '/project-deepdive',
    format: 'guided Q&A',
    category: 'technical',
    status: 'beta',
    badge: 'Beta',
    menus: ['interviews'],
    inHub: true,
    description: 'Pick a resume project or add one manually and cover purpose, role, design, hard problems, scaling and improvements.',
    bestFor: 'Projects on your resume, or ones you add, that interviewers will probe.',
    duration: '15–20 min',
    aiCost: 6,
    steps: [
      'Choose a resume project or add one manually.',
      'Answer six focused questions.',
      'Respond to follow-ups on weak spots.',
      'Get a score for every area.',
    ],
    reportIncludes: ['Score per project area', 'Missing details', 'Improvement suggestions'],
    tips: ['Be specific about your own contribution.', 'Mention trade-offs and what you would change.'],
    guide: {
      summary: 'A guided conversation about a project from your resume or one you add manually. Pick a project, answer six focused questions and short follow-ups, then see where your explanation is strong and where details are missing.',
      whoFor: 'Best for candidates preparing to explain a resume project, or one they add manually, before a technical or system-design round.',
      steps: [
        'Pick a project from your resume or add a project manually.',
        'Answer six questions covering purpose, your role, design choices, a hard problem, scaling and improvements.',
        'Answer short follow-ups on weak or unclear spots.',
        'Read your report with a score per area, weak points and how to improve.',
        'Review the weak points and improvement suggestions for each area and use them to rewrite your answer.',
      ],
      reportIncludes: [
        'Score per project area',
        'Weak points and missing details',
        'How to improve each area',
        'Improvement suggestions for each weak area',
      ],
      rules: [
        'Follow-ups and feedback are prompted to use only the project details and answers you provide; AI can be imperfect, so check suggestions against what you actually built.',
        'The core round covers six areas: purpose, your role, design choices, a hard problem, scaling and improvements.',
        'You must answer all six areas before follow-ups can be generated.',
      ],
      tips: [
        'State what you personally built and decided.',
        'Mention trade-offs and what you would change now.',
        'Use concrete numbers or outcomes where you have them.',
      ],
      notes: [
        'AI feedback is prompted to stay grounded in your project details but can be imperfect; treat it as practice guidance.',
        'Requires a project from your resume, or you can add one manually.',
      ],
      requirements: { resume: false, microphone: false, sandbox: false },
      faqs: [
        { q: 'Will the AI make up details about my project?', a: 'Follow-ups and feedback are prompted to use only the project information and answers you provide, but AI can be imperfect. Check every suggestion against what you actually built.' },
        { q: 'Which six areas are covered?', a: 'Purpose, your role, design choices, a hard problem, scaling and improvements.' },
      ],
      preview: {
        kind: 'tabs',
        label: 'Six project areas — static demo',
        items: [
          { label: 'Purpose', detail: 'What problem did the project solve?' },
          { label: 'Role', detail: 'What did you personally own and build?' },
          { label: 'Design', detail: 'Which key design or tech choices did you make, and why?' },
          { label: 'Hard problem', detail: 'What was a hard problem you hit and how did you solve it?' },
          { label: 'Scaling', detail: 'How would it handle more users, data or load?' },
          { label: 'Improvements', detail: 'What would you improve next, and why?' },
        ],
      },
    },
    prefill: {},
  },
  {
    id: 'hr-round',
    name: 'HR Round',
    icon: Handshake,
    color: 'amber',
    route: '/hr-round',
    format: 'Q&A',
    category: 'behavioral',
    status: 'beta',
    badge: 'Beta',
    menus: ['interviews'],
    inHub: true,
    description: 'Behavioral questions with structure, relevance, clarity and length scores, STAR notes on experience answers and an AI-suggested improved answer.',
    bestFor: 'Culture-fit, motivation and teamwork rounds.',
    duration: '10–15 min',
    aiCost: 5,
    steps: [
      'Pick a behavioral prompt.',
      'Answer in your own words.',
      'Get structured feedback and STAR notes on experience answers.',
      'Retry and compare both attempts on this page.',
    ],
    reportIncludes: ['Structure, relevance, clarity and length scores', 'STAR notes on conflict and failure answers', 'Improved sample answer', 'In-page attempt comparison'],
    tips: ['Use real examples with a measurable result.', 'Keep answers under two minutes.'],
    guide: {
      summary: 'A behavioural practice round for the questions that shape culture fit and motivation. Choose fresher or experienced and a target role, answer realistic HR questions, get scores on structure, relevance, clarity and length plus STAR notes on experience prompts, and review an AI-suggested improved answer. Retry to compare attempts on the page during your session.',
      whoFor: 'Best for candidates preparing for HR screening, culture-fit, motivation, teamwork or salary conversations.',
      steps: [
        'Choose fresher or experienced and a target role.',
        'Answer questions on introduction, strengths, weaknesses, conflict, failure, career goals and salary.',
        'Get structure, relevance, clarity and length scores; conflict and failure answers also include STAR notes.',
        'Retry the question and compare both attempts on the page. Attempts stay in this page session and are not saved to History.',
        'Review an AI-suggested improved version drafted from your answer with gaps highlighted; AI can be imperfect, so check it against your own experience.',
      ],
      reportIncludes: [
        'Structure, relevance, clarity and length scores',
        'STAR notes on conflict and failure answers',
        'AI-suggested improved version, drafted from your answer',
        'In-page attempt comparison (not saved to History)',
      ],
      rules: [
        'Feedback scores structure, relevance, clarity and answer length.',
        'Conflict and failure answers include STAR notes for Situation, Task, Action and Result.',
        'The suggested improved version is prompted to use only the facts you wrote; AI can be imperfect, so verify it.',
        'Retry and compare attempts stay on this page during your session; they are not saved to your account or History.',
      ],
      tips: [
        'Use real examples with a measurable result.',
        'Keep each answer focused and ideally under two minutes.',
        'Retry once after reading feedback and compare both attempts.',
      ],
      notes: [
        'No resume or microphone is required.',
        'Uses AI to evaluate answers and draft suggestions. Attempts stay on this page and are not saved to your account or History.',
      ],
      requirements: { resume: false, microphone: false, sandbox: false },
      faqs: [
        { q: 'What is STAR feedback?', a: 'For conflict and failure questions, it checks whether your answer gives a clear Situation, Task, Action and Result, alongside structure, relevance, clarity and length scores. Other prompts are scored on structure, relevance, clarity and length.' },
        { q: 'Can I retry a question?', a: 'Yes. Retry after reading the feedback and use Compare attempts to review the previous and latest scores side by side on this page. Attempts are not saved to History.' },
      ],
      preview: {
        kind: 'tabs',
        label: 'STAR check — static demo',
        items: [
          { label: 'Situation', detail: 'Set the scene in one line.' },
          { label: 'Task', detail: 'Explain what you needed to achieve.' },
          { label: 'Action', detail: 'Describe what you personally did.' },
          { label: 'Result', detail: 'Share the outcome, with a measurable result if you have one.' },
        ],
      },
    },
    prefill: {},
  },
  {
    id: 'ai-followup',
    name: 'AI Follow-up Interview',
    icon: MessageSquareMore,
    color: 'violet',
    route: '/followup',
    format: 'chat',
    category: 'technical',
    status: 'ready',
    badge: null,
    menus: ['interviews'],
    inHub: true,
    description: 'A chat-style interview that asks up to two follow-ups per question and offers a hint when you are stuck.',
    bestFor: 'Practising depth and defending your reasoning.',
    duration: '20–30 min',
    aiCost: 12,
    steps: [
      'Choose technologies and a level.',
      'Answer main questions in chat.',
      'Respond to follow-ups and request a hint if stuck.',
      'End the session for an accuracy, depth and clarity report.',
    ],
    reportIncludes: ['Accuracy, depth and clarity', 'Per-question feedback', 'Topics to study'],
    tips: ['Explain the why, not just the what.', 'Use the hint instead of skipping when stuck.'],
    guide: {
      summary: 'A chat-style interview that probes the depth behind your answers. Choose technologies, level and 5 to 8 questions; answer one at a time and the AI asks up to 2 follow-ups per question.',
      whoFor: 'Best for candidates who want to practise explaining their reasoning and defending technical decisions in a back-and-forth conversation.',
      steps: [
        'Pick technologies, your level and 5 to 8 questions.',
        'Answer one question at a time in the chat.',
        'The AI asks up to 2 follow-ups based on your answer.',
        'Use the hint if you are stuck.',
        'Finish the interview for your report. Progress is saved, so a refresh resumes the session.',
      ],
      reportIncludes: [
        'Accuracy, depth and clarity scores out of 10',
        'Feedback per question',
        'A better sample answer',
        'Topics to study next',
      ],
      rules: [
        'Answers are not revealed during the interview.',
        'Up to 2 follow-ups are asked per main question.',
        'A hint is available for each question without revealing the answer.',
        'Progress is saved so a refresh resumes the interview.',
      ],
      tips: [
        'Explain the why, not just the what.',
        'Use the hint when stuck instead of leaving the answer blank.',
        'Treat follow-ups as a chance to add detail and trade-offs.',
      ],
      notes: [
        'Progress is saved on the server, so a refresh resumes your session.',
        'Uses AI to generate follow-ups, hints and feedback.',
      ],
      requirements: { resume: false, microphone: false, sandbox: false },
      faqs: [
        { q: 'How many follow-up questions will I get?', a: 'Up to two per main question. You choose 5 to 8 main questions when you start.' },
        { q: 'What happens if I refresh the page?', a: 'Your progress is saved, so a refresh resumes the interview where you left off.' },
      ],
      preview: {
        kind: 'chat',
        label: 'Sample chat — static demo',
        messages: [
          { from: 'ai', text: 'How would you cache expensive API responses?' },
          { from: 'you', text: 'I would add a Redis layer with a short TTL and invalidate on writes.' },
          { from: 'ai', text: 'Follow-up: what changes when traffic grows 10x and the cache gets hot?' },
        ],
      },
    },
    prefill: { level: 'junior', questionCount: 5 },
  },
  {
    id: 'voice-interview',
    name: 'Voice Interview',
    icon: Mic,
    color: 'cyan',
    route: '/voice-interview',
    format: 'voice',
    category: 'behavioral',
    status: 'beta',
    badge: 'Beta',
    menus: ['interviews'],
    inHub: true,
    description: 'Spoken questions and recorded answers with pace and filler-word insights.',
    bestFor: 'Practising how you sound, not only what you know.',
    duration: '15–20 min',
    aiCost: 12,
    steps: [
      'Allow microphone access when prompted.',
      'Listen to the question and record your answer.',
      'Review the transcript and submit.',
      'Read pace and filler-word feedback.',
    ],
    reportIncludes: ['Transcript and answer score', 'Pace and filler words', 'Per-question feedback'],
    tips: ['Find a quiet room.', 'Audio is processed for transcription and is not stored by MockAI.'],
    guide: {
      summary: 'A spoken interview round where you listen to a question, record your answer and review the transcript before submitting. It gives feedback on accuracy, depth, clarity, speaking pace and filler words.',
      whoFor: 'Best for candidates who want to practise how they sound as well as what they know, including pace, filler words and clarity.',
      steps: [
        'Allow microphone access when your browser asks.',
        'Listen to the question.',
        'Record your answer, then edit the transcript before submitting.',
        'Use typing as a fallback at any time if speech recognition or the microphone is unavailable.',
        'Read your report on accuracy, depth, clarity, speaking pace and filler words.',
      ],
      reportIncludes: [
        'Accuracy, depth and clarity scores',
        'Speaking pace',
        'Filler words',
        'Per-question feedback',
      ],
      rules: [
        'Audio is not stored by MockAI after transcription.',
        "In some browsers speech recognition is processed by the browser's speech service.",
        'If browser speech recognition is unavailable, the recording is sent to MockAI and transcribed with Google Gemini; it is kept in memory during transcription and is not saved.',
        'Your accent is never judged.',
        'Typing is always available as a fallback.',
        'Best in Chrome and Edge; speech support is limited in Firefox.',
      ],
      tips: [
        'Find a quiet room and test your microphone first.',
        "Pause briefly instead of filling gaps with 'um' or 'like'.",
        'Review the transcript before submitting so recognition mistakes do not affect your score.',
      ],
      notes: [
        "Privacy: in some browsers speech recognition is processed by the browser's speech service. If browser recognition is unavailable, MockAI sends the recording to Google Gemini for transcription and does not store the audio.",
        'Browser support: best in Chrome and Edge; limited in Firefox. Typing is always available as a fallback.',
        'Accent is never judged; nothing is scored until you confirm the transcript.',
      ],
      requirements: { resume: false, microphone: true, sandbox: false },
      faqs: [
        { q: 'Does MockAI store my audio?', a: 'No. MockAI does not store audio. Some browsers process speech with their own speech service; if browser recognition is unavailable, the recording is sent to MockAI and transcribed with Google Gemini and not stored. You can review the transcript and type instead at any time.' },
        { q: 'Can I type instead of speaking?', a: 'Yes. Typing is always available as a fallback, including in Firefox where built-in speech-to-text is limited.' },
      ],
      preview: {
        kind: 'toggle',
        label: 'Sample voice output — static demo',
        tabs: ['Transcript', 'Metrics'],
        content: {
          Transcript: '“I led the checkout migration and cut page load time by 35%…” — editable before you submit.',
          Metrics: 'Accuracy, depth and clarity scores, plus speaking pace and filler words, are shown after submission.',
        },
      },
    },
    prefill: { level: 'junior', questionCount: 5 },
  },
  {
    id: 'live-coding',
    name: 'Live Coding Round',
    icon: Code2,
    color: 'lime',
    route: null,
    format: 'code',
    category: 'coding',
    status: 'coming-soon',
    badge: 'Coming soon',
    menus: ['interviews'],
    inHub: true,
    description: 'A code-editor round in JavaScript, Python or Java with visible and hidden tests.',
    bestFor: 'Practising algorithms under a timer.',
    duration: '25–40 min',
    aiCost: 6,
    steps: [
      'Choose a language and problem.',
      'Write and run your solution.',
      'Run hidden tests and fix failures.',
      'Read code-quality feedback.',
    ],
    reportIncludes: ['Test results', 'Complexity feedback', 'Code-quality notes'],
    tips: ['A code sandbox service still needs to be connected.'],
    disabledReason: 'Coding sandbox is not connected yet.',
    guide: {
      summary: 'A timed coding round in JavaScript, Python or Java. Read a problem, write code in the editor, run it against visible tests, then submit against all tests.',
      whoFor: 'Best for candidates preparing for coding screens and wanting feedback on correctness, time taken and code quality.',
      steps: [
        'Choose a language: JavaScript, Python or Java.',
        'Read the problem and note the visible examples and tests.',
        'Write your solution in the code editor.',
        'Run your code against the visible tests and fix any failures.',
        'Submit against all tests to get your report.',
      ],
      reportIncludes: [
        'Tests passed',
        'Time taken',
        'Feedback on code quality',
        'Estimated complexity',
      ],
      rules: [
        'Code runs in an isolated sandbox with time, memory and output limits and no network access.',
        'Hidden tests are never shown.',
        'Complexity is an estimate.',
        'Correctness comes only from the tests.',
      ],
      tips: [
        'Use the visible tests to catch edge cases before submitting.',
        'Check time and space costs before you submit.',
        'Keep functions small and readable; quality feedback considers clarity.',
      ],
      notes: [
        'Coming soon: the coding sandbox is not connected yet, so Start is disabled while the guide stays readable.',
        'When available, code will run in an isolated sandbox with time, memory and output limits and no network access.',
        'Hidden tests are never shown. Correctness comes only from the tests; complexity is an estimate.',
      ],
      requirements: { resume: false, microphone: false, sandbox: true },
      faqs: [
        { q: 'Why can I not start the Live Coding Round?', a: 'It is marked Coming soon because the coding sandbox service is not connected yet. You can still read the full guide.' },
        { q: 'Which languages will it support?', a: 'JavaScript, Python and Java.' },
      ],
      preview: {
        kind: 'code',
        label: 'Sample editor — static demo',
        code: 'function twoSum(nums, target) {\n  // sample only — not executed\n  return [];\n}',
        tests: ['Visible test 1 · passed', 'Visible test 2 · failed'],
      },
    },
    prefill: {},
  },
  {
    id: 'resume-proof',
    name: 'Resume Proof Score',
    icon: ShieldCheck,
    color: 'violet',
    route: '/ats',
    format: 'analysis',
    category: 'practice',
    status: 'ready',
    badge: null,
    menus: ['practice'],
    inHub: false,
    description: 'Check how your resume parses against ATS-style rules and a job description, and see which sections, keywords and content to fix.',
    bestFor: 'Finding resume parsing, section and keyword gaps before you apply.',
    duration: '2–5 min',
    aiCost: 4,
    steps: [
      'Upload a resume or paste a job description.',
      'Read the parsing, section and keyword checks.',
      'Review the issues and suggested fixes.',
      'Re-check to compare scores.',
    ],
    reportIncludes: ['ATS-style score breakdown', 'Missing keywords', 'Issues by parsing, sections, keywords and content', 'Before/after fixes'],
    tips: ['Use the same keywords as the target job.', 'Keep sections clearly labelled.'],
    guide: {
      summary: 'A rule-based resume parsing, section, keyword and content check against a job description, with practical fixes.',
      whoFor: 'Best for candidates who want to catch resume parsing issues and keyword gaps before applying.',
      steps: [
        'Upload a resume and optionally paste a target job description.',
        'Read the parsed layout, sections, keyword and content checks.',
        'Review the issues and suggested fixes.',
        'Re-check to compare the updated result.',
      ],
      reportIncludes: ['ATS-style score breakdown', 'Missing keywords', 'Issues by parsing, sections, keywords and content', 'Before/after fixes'],
      rules: [
        'The score is guidance, not an official ATS score or a guarantee of passing any company ATS.',
        'Resumes must be PDF or DOCX and no larger than 5 MB.',
        'Re-checks compare against your earlier saved report.',
      ],
      tips: [
        'Use the same keywords as the target job where they honestly match your experience.',
        'Keep section headings clear and standard.',
      ],
      notes: [
        'Requires a MockAI account and a text-based PDF or DOCX resume.',
        'Uses AI to suggest fixes; the resume check itself is rule-based and not an official ATS score.',
      ],
      requirements: { resume: true, microphone: false, sandbox: false },
      faqs: [
        { q: 'Is this the same as an employer ATS?', a: 'No. It is a preparation check based on parsing, section, keyword and content rules, not an official ATS score or a guarantee of passing a specific company ATS.' },
      ],
      preview: null,
    },
    prefill: {},
  },
  {
    id: 'recommended-practice',
    name: 'Recommended Practice',
    icon: Sparkles,
    color: 'cyan',
    route: '/dashboard',
    hash: '#recommended',
    format: 'plan',
    category: 'practice',
    status: 'ready',
    badge: null,
    menus: ['practice'],
    inHub: false,
    description: 'A short, rule-based plan built from your weakest skills and due reviews.',
    bestFor: 'Deciding what to practise next.',
    duration: 'Varies',
    aiCost: 0,
    steps: [
      'Read the reason attached to each suggestion.',
      'Open one suggestion with its settings pre-filled.',
      'Finish it and check your updated dashboard.',
    ],
    reportIncludes: ['Weakest skills', 'Due reviews', 'A next session suggestion'],
    tips: ['Follow the reason, not the score alone.'],
    guide: {
      summary: 'A rule-based next-step plan on your dashboard. It uses your weakest skills, due mistake reviews and untried interview types to suggest what to practise next.',
      whoFor: 'Best for candidates who have a dashboard history and want a clear next action instead of guessing what to study.',
      steps: [
        'Open your dashboard to see the suggested next sessions.',
        'Read the reason attached to each recommendation.',
        'Open a suggestion with its settings pre-filled, or start the matching feature.',
        'Finish the session and check the updated dashboard.',
      ],
      reportIncludes: ['Weakest skills', 'Due reviews', 'Untried feature suggestions', 'A reason for each recommendation'],
      rules: [
        'Recommendations are rule-based and do not call AI to rank them.',
        'Priority favours an active interview, then due reviews, then a weak skill, then an untried feature.',
      ],
      tips: ['Follow the reason attached to a recommendation, not a score alone.'],
      notes: [
        'Requires a MockAI account with dashboard history to personalise suggestions.',
        'Uses no AI actions to produce the recommendations themselves.',
      ],
      requirements: { resume: false, microphone: false, sandbox: false },
      faqs: [
        { q: 'How are recommendations chosen?', a: 'They follow fixed rules based on active interviews, due reviews, your weakest skills and interview types you have not tried yet.' },
      ],
      preview: null,
    },
    prefill: {},
  },
]

export const GUIDE_CATEGORIES = [
  { id: 'all', label: 'All' },
  { id: 'technical', label: 'Technical' },
  { id: 'behavioral', label: 'Behavioral' },
  { id: 'coding', label: 'Coding' },
  { id: 'practice', label: 'Practice' },
]

export const FINDER_GOALS = [
  { id: 'technical', label: 'Technical', description: 'Role skills, tools and concepts' },
  { id: 'behavioral', label: 'Behavioral', description: 'HR, teamwork and communication' },
  { id: 'coding', label: 'Coding', description: 'Algorithms and live code (coming soon)' },
  { id: 'job-specific', label: 'Job-specific', description: 'One target job post' },
]

export const FINDER_TIMES = [
  { id: '10', label: '10 min', description: 'Quick session' },
  { id: '20', label: '20 min', description: 'Standard session' },
  { id: '45+', label: '45+ min', description: 'Deep practice' },
]

const RECOMMENDATION_MATRIX = {
  technical: { 10: 'technical-test', 20: 'ai-followup', '45+': 'project-deepdive' },
  behavioral: { 10: 'hr-round', 20: 'voice-interview', '45+': 'hr-round' },
  coding: { 10: 'live-coding', 20: 'live-coding', '45+': 'live-coding' },
  'job-specific': { 10: 'jd-interview', 20: 'jd-interview', '45+': 'jd-interview' },
}

/** General public FAQ used by the accordion, JSON-LD and command palette. */
export const GUIDE_FAQS = [
  {
    q: 'Is MockAI free?',
    a: 'Yes. Creating an account and reading the public feature guide are free, and no credit card is required. A daily AI quota applies to AI Follow-up Interview and Voice transcription requests; other rounds have their own request limits.',
  },
  {
    q: 'Which resume formats can I upload?',
    a: 'PDF or DOCX files up to 5 MB. Use a text-based resume rather than a scanned image so the parser can read enough text.',
  },
  {
    q: 'How does scoring work?',
    a: 'Objective answers are graded automatically and written answers are graded by AI against a rubric. Scores and optional Resume Proof labels are shown only after you submit; Resume Proof labels are practice signals, not an official ATS score.',
  },
  {
    q: 'What does Practice My Mistakes do?',
    a: 'It saves questions you get wrong, leave unanswered or flag in a finished test. They come back after 1 day and 3 days; two correct reviews in a row mark an item learned, with one final refresher 7 days later, and a wrong answer resets it to 1 day.',
  },
  {
    q: 'Is my data private?',
    a: 'Your resume, answers, reports and profile are tied to your account and scoped to you. This public guide is static and loads no user data. You can delete your saved resume or account from Profile; deleting your account removes your saved data, reports and usage records.',
  },
  {
    q: 'Does the Voice Interview store my audio?',
    a: "No. MockAI does not store audio. Some browsers process speech with their own speech service; if browser recognition is unavailable, the recording is sent to MockAI and transcribed with Google Gemini and not stored. You can edit the transcript before submitting, and typing is always available as a fallback.",
  },
  {
    q: 'Which languages does the Live Coding Round support?',
    a: 'JavaScript, Python and Java. The round is marked Coming soon while the coding sandbox is being connected, so Start is disabled.',
  },
  {
    q: 'Is there a daily AI limit?',
    a: 'Yes. The daily quota applies to AI Follow-up Interview and Voice transcription requests, resets at midnight India Standard Time (Asia/Kolkata), and is shown in the signed-in header. Reaching it pauses those AI requests while saved reports and other rounds remain available.',
  },
  {
    q: 'Can I use MockAI without logging in?',
    a: 'You can read this feature guide without an account. Uploading a resume, taking an interview, saving reports and using Practice My Mistakes require logging in with a one-time code.',
  },
]

export const FEATURE_TONES = {
  violet: {
    text: 'text-violet-300',
    bg: 'bg-violet-400/10',
    border: 'border-violet-400/25',
    solid: 'bg-violet-400',
    gradient: 'from-violet-500/30 via-violet-500/5 to-transparent',
    hex: '#a78bfa',
  },
  cyan: {
    text: 'text-cyan-300',
    bg: 'bg-cyan-400/10',
    border: 'border-cyan-400/25',
    solid: 'bg-cyan-400',
    gradient: 'from-cyan-500/30 via-cyan-500/5 to-transparent',
    hex: '#22d3ee',
  },
  magenta: {
    text: 'text-pink-300',
    bg: 'bg-pink-400/10',
    border: 'border-pink-400/25',
    solid: 'bg-pink-400',
    gradient: 'from-pink-500/30 via-pink-500/5 to-transparent',
    hex: '#f472b6',
  },
  lime: {
    text: 'text-lime-300',
    bg: 'bg-lime-400/10',
    border: 'border-lime-400/25',
    solid: 'bg-lime-400',
    gradient: 'from-lime-500/30 via-lime-500/5 to-transparent',
    hex: '#a3e635',
  },
  amber: {
    text: 'text-amber-300',
    bg: 'bg-amber-400/10',
    border: 'border-amber-400/25',
    solid: 'bg-amber-400',
    gradient: 'from-amber-500/30 via-amber-500/5 to-transparent',
    hex: '#fbbf24',
  },
  rose: {
    text: 'text-rose-300',
    bg: 'bg-rose-400/10',
    border: 'border-rose-400/25',
    solid: 'bg-rose-400',
    gradient: 'from-rose-500/30 via-rose-500/5 to-transparent',
    hex: '#fb7185',
  },
}

export const featureTone = (feature) => FEATURE_TONES[feature?.color] || FEATURE_TONES.violet

export const getFeature = (id) => FEATURES.find(feature => feature.id === id) || null

export const featuresForMenu = (menu) => FEATURES.filter(feature => feature.menus?.includes(menu))

export const hubFeatures = () => FEATURES.filter(feature => feature.inHub)

export const isFeatureAvailable = (feature) => Boolean(feature && feature.route && feature.status !== 'coming-soon')

export const statusLabel = (feature) => {
  if (!feature) return ''
  if (feature.status === 'coming-soon') return 'Coming soon'
  return feature.badge || ''
}

/** Build a route string with optional prefill query params. */
export const featureTo = (feature, prefill = null) => {
  if (!feature?.route) return null
  const params = new URLSearchParams()
  const values = prefill || feature.prefill || {}
  Object.entries(values).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') params.set(key, String(value))
  })
  const query = params.toString()
  return `${feature.route}${query ? `?${query}` : ''}${feature.hash && !query ? feature.hash : ''}`
}

/** Safe same-origin destination for post-login navigation. */
export const DEFAULT_RETURN_TO = '/dashboard'

export const sanitizeReturnTo = (value, fallback = DEFAULT_RETURN_TO) => {
  if (typeof value !== 'string') return fallback
  if (/[\u0000-\u001f\u007f]/.test(value)) return fallback
  const raw = value.trim()
  if (!raw || raw.length > 2000) return fallback
  if (!raw.startsWith('/') || raw.startsWith('//') || raw.startsWith('/\\')) return fallback
  if (raw.includes('\\')) return fallback
  if (/^[a-z][a-z0-9+.-]*:/i.test(raw)) return fallback
  try {
    const base = 'https://mockai.local'
    const url = new URL(raw, base)
    if (url.origin !== base) return fallback
    const decodedPath = decodeURIComponent(url.pathname)
    if (decodedPath.startsWith('//') || decodedPath.includes('\\')) return fallback
    return `${url.pathname}${url.search}${url.hash}` || fallback
  } catch {
    return fallback
  }
}

export const featureReturnTo = (feature) => {
  if (!feature) return DEFAULT_RETURN_TO
  return sanitizeReturnTo(featureTo(feature) || DEFAULT_RETURN_TO)
}

export const featureAnchor = (feature) => `feature-${feature.id}`

export const compareFeatureRows = (features = hubFeatures()) =>
  features.map(feature => ({
    id: feature.id,
    name: feature.name,
    icon: feature.icon,
    color: feature.color,
    format: feature.format || feature.category,
    duration: feature.duration,
    usesAI: Number(feature.aiCost) > 0,
    needsResume: Boolean(feature.guide?.requirements?.resume),
    needsMicrophone: Boolean(feature.guide?.requirements?.microphone),
    status: feature.status,
    available: isFeatureAvailable(feature),
    scoreReport: (feature.guide?.reportIncludes?.length || 0) > 0,
    bestFor: feature.bestFor,
  }))

/** Pick one recommended feature using the config only. */
export const recommendFeature = ({ goal = 'technical', time = '20' } = {}, features = hubFeatures()) => {
  const wanted = RECOMMENDATION_MATRIX[goal]?.[time] || RECOMMENDATION_MATRIX.technical[20]
  return features.find(feature => feature.id === wanted)
    || features.find(feature => feature.id === 'technical-test')
    || features[0]
    || null
}

export const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard },
  { id: 'interviews', label: 'Interviews', menu: 'interviews', icon: Compass },
  { id: 'practice', label: 'Practice', menu: 'practice', to: '/practice', icon: Brain },
  { id: 'history', label: 'History', to: '/history', icon: History },
  { id: 'profile', label: 'Profile', to: '/profile', icon: User },
]

export const BOTTOM_TABS = [
  { id: 'dashboard', label: 'Home', to: '/dashboard', icon: Home },
  { id: 'interviews', label: 'Interviews', icon: Compass, menu: 'interviews' },
  { id: 'practice', label: 'Practice', to: '/practice', icon: Brain, badgeKey: 'practice' },
  { id: 'history', label: 'History', to: '/history', icon: History },
  { id: 'profile', label: 'Profile', to: '/profile', icon: User },
]

export const PRACTICE_MISTAKE_ID = 'practice-mistakes'

/** Command-palette entries derived from the same feature config. */
export const featureCommands = ({ scope = 'all' } = {}) => {
  const source = scope === 'guest' ? hubFeatures() : FEATURES
  return source.map(feature => ({
    id: `feature-${feature.id}`,
    label: feature.status === 'coming-soon' ? `${feature.name} (coming soon)` : feature.name,
    group: scope === 'guest' ? 'Feature guide' : 'Features',
    icon: feature.icon,
    keywords: `${feature.category} ${feature.description} ${feature.bestFor || ''}`,
    disabled: !isFeatureAvailable(feature),
    path: feature.route,
    prefill: feature.prefill,
    feature,
  }))
}
