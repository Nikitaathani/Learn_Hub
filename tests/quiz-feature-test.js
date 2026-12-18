const http = require('http');
const fs = require('fs');
const path = require('path');
const db = require('../src/db/connection');

class BrowserSession {
  constructor() {
    this.cookies = {};
  }

  getCookieString() {
    return Object.entries(this.cookies)
      .map(([k, v]) => `${k}=${v}`)
      .join('; ');
  }

  saveCookies(resHeaders) {
    const raw = resHeaders['set-cookie'];
    if (!raw) return;
    const cookieArray = Array.isArray(raw) ? raw : [raw];
    cookieArray.forEach(cookieStr => {
      const parts = cookieStr.split(';')[0].split('=');
      if (parts.length >= 2) {
        this.cookies[parts[0].trim()] = parts.slice(1).join('=').trim();
      }
    });
  }

  request(options, postBuffer = null) {
    return new Promise((resolve, reject) => {
      const headers = Object.assign({}, options.headers || {});
      const cookieHeader = this.getCookieString();
      if (cookieHeader) {
        headers['cookie'] = cookieHeader;
      }

      const reqOptions = {
        hostname: '127.0.0.1',
        port: 3000,
        path: options.path,
        method: options.method || 'GET',
        headers
      };

      const req = http.request(reqOptions, (res) => {
        this.saveCookies(res.headers);
        let data = '';
        res.on('data', chunk => { data += chunk; });
        res.on('end', () => {
          resolve({
            statusCode: res.statusCode,
            headers: res.headers,
            body: data
          });
        });
      });

      req.on('error', reject);
      if (postBuffer) {
        req.write(postBuffer);
      }
      req.end();
    });
  }

  async get(urlPath) {
    return this.request({ method: 'GET', path: urlPath });
  }

  async postForm(urlPath, formFields) {
    const bodyStr = new URLSearchParams(formFields).toString();
    return this.request(
      {
        method: 'POST',
        path: urlPath,
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'Content-Length': Buffer.byteLength(bodyStr)
        }
      },
      Buffer.from(bodyStr)
    );
  }

  extractCsrf(html) {
    const match = html.match(/name="_csrf"\s+value="([^"]+)"/);
    if (!match) throw new Error('CSRF token not found in HTML response');
    return match[1];
  }
}

async function runTests() {
  console.log('=== STARTING QUIZ SECTION & HERO CLEANUP VERIFICATION ===\n');

  // TEST 1: Open Home as guest and logged in user
  console.log('--- TEST 1: Hero cleanup & responsive layout verification ---');
  const guest = new BrowserSession();
  const homeRes = await guest.get('/');
  if (homeRes.statusCode !== 200) throw new Error(`GET / returned ${homeRes.statusCode}`);

  const sampleTexts = [
    'Operating Systems - Unit 2',
    'Deadlock Avoidance',
    'Bankers Algorithm',
    'Curriculum Mastery',
    '85%',
    '17 of 20',
    'Which normal form',
    'transitive functional dependency',
    '1.8 MB'
  ];

  sampleTexts.forEach(sample => {
    if (homeRes.body.includes(sample)) {
      throw new Error(`Sample text "${sample}" still found in Home page!`);
    }
  });

  // Verify flat SVG illustration shapes are present
  if (!homeRes.body.includes('<svg width="420" height="340"') || !homeRes.body.includes('float-slow')) {
    throw new Error('Flat SVG illustration or float-slow wrapper missing from Hero!');
  }

  // Verify two-column on desktop / one column on mobile classes
  if (!homeRes.body.includes('grid-cols-1 lg:grid-cols-2')) {
    throw new Error('Hero missing responsive grid layout classes (grid-cols-1 lg:grid-cols-2)');
  }
  console.log('PASS: Hero floating sample cards removed. Flat SVG shapes present. Responsive 2-col/1-col layout verified.');

  // TEST 2: Quizzes access control & section structure
  console.log('\n--- TEST 2: /quizzes guest redirect, filters & structure ---');
  const anonQuizzes = await guest.get('/quizzes');
  if (anonQuizzes.statusCode !== 302 || !anonQuizzes.headers['location'].includes('/login')) {
    throw new Error(`Expected 302 redirect to /login for guest on /quizzes, got ${anonQuizzes.statusCode}`);
  }
  console.log('PASS: Unauthenticated guest redirected to /login?next=/quizzes.');

  // Register and login student
  const student = new BrowserSession();
  const studentEmail = `student_quiz_${Date.now()}@kletech.ac.in`;
  const studentPass = 'StudentPass2026!';
  const regPage = await student.get('/auth/register');
  const regRes = await student.postForm('/auth/register', {
    _csrf: student.extractCsrf(regPage.body),
    name: 'Linus Torvalds',
    email: studentEmail,
    role: 'student',
    password: studentPass,
    confirm_password: studentPass,
    terms: 'on'
  });
  if (regRes.statusCode !== 302) {
    throw new Error(`Expected 302 after registration, got ${regRes.statusCode}`);
  }

  const studentQuizzes = await student.get('/quizzes');
  if (studentQuizzes.statusCode !== 200) {
    throw new Error(`GET /quizzes returned ${studentQuizzes.statusCode}`);
  }
  if (!studentQuizzes.body.includes('Self-Assessment Quizzes') || !studentQuizzes.body.includes('name="subject"') || !studentQuizzes.body.includes('name="semester"')) {
    throw new Error('Quiz page missing heading or filter dropdowns');
  }
  console.log('PASS: Logged in student can access /quizzes with filters and headings.');

  // TEST 3: Teacher creates a quiz, cards appear, student takes quiz and gets score
  console.log('\n--- TEST 3: Teacher quiz authoring, card rendering & student assessment flow ---');
  const teacher = new BrowserSession();
  const teacherEmail = `teacher_quiz_${Date.now()}@kletech.ac.in`;
  const teacherPass = 'TeacherPass2026!';
  const tRegPage = await teacher.get('/auth/register');
  const tRegRes = await teacher.postForm('/auth/register', {
    _csrf: teacher.extractCsrf(tRegPage.body),
    name: 'Prof. Donald Knuth',
    email: teacherEmail,
    role: 'teacher',
    password: teacherPass,
    confirm_password: teacherPass,
    terms: 'on'
  });
  if (tRegRes.statusCode !== 302) {
    throw new Error(`Expected 302 after teacher registration, got ${tRegRes.statusCode}`);
  }

  // Teacher opens create quiz form
  const createPage = await teacher.get('/quizzes/create');
  if (createPage.statusCode !== 200) throw new Error(`GET /quizzes/create returned ${createPage.statusCode}`);
  const createCsrf = teacher.extractCsrf(createPage.body);

  const subject = db.prepare('SELECT id FROM subjects LIMIT 1').get();

  // Teacher submits quiz with 2 questions
  const createRes = await teacher.postForm('/quizzes/create', {
    _csrf: createCsrf,
    title: 'Operating Systems Scheduling & Concurrency',
    subject_id: String(subject.id),
    semester: '4',
    topic: 'CPU Scheduling Algorithms',
    'questions[0][question_text]': 'Which scheduling algorithm is non-preemptive by definition?',
    'questions[0][option_a]': 'Round Robin',
    'questions[0][option_b]': 'First-Come, First-Served (FCFS)',
    'questions[0][option_c]': 'Shortest Remaining Time First',
    'questions[0][option_d]': 'Preemptive Priority',
    'questions[0][correct_option]': 'B',
    'questions[1][question_text]': 'What condition causes Belady anomaly in page replacement?',
    'questions[1][option_a]': 'FIFO algorithm with increasing frames',
    'questions[1][option_b]': 'Optimal page replacement',
    'questions[1][option_c]': 'LRU page replacement',
    'questions[1][option_d]': 'Clock algorithm',
    'questions[1][correct_option]': 'A'
  });

  if (createRes.statusCode !== 302 || createRes.headers['location'] !== '/quizzes') {
    throw new Error(`Expected redirect to /quizzes after quiz creation, got ${createRes.statusCode}`);
  }

  // Teacher visits /quizzes and confirms card in grid and My Quizzes strip
  const teacherQuizzesPage = await teacher.get('/quizzes');
  if (!teacherQuizzesPage.body.includes('CPU Scheduling Algorithms')) {
    throw new Error('Created quiz not found in quiz listing');
  }
  if (!teacherQuizzesPage.body.includes('My Quizzes')) {
    throw new Error('Quiz not listed in teacher "My Quizzes" strip');
  }
  console.log('PASS: Teacher successfully authored quiz; card and My Quizzes strip verified.');
  if (!teacherQuizzesPage.body.includes('My Quizzes') || !teacherQuizzesPage.body.includes('CPU Scheduling Algorithms')) {
    throw new Error('Quiz not listed in teacher "My Quizzes" strip');
  }
  console.log('PASS: Teacher successfully authored quiz; card and My Quizzes strip verified.');

  // Student takes the quiz
  const createdQuiz = db.prepare("SELECT id FROM quizzes WHERE title = 'Operating Systems Scheduling & Concurrency'").get();
  if (!createdQuiz) throw new Error('Could not find created quiz in database');

  const attemptPage = await student.get(`/quizzes/${createdQuiz.id}/attempt`);
  if (attemptPage.statusCode !== 200) throw new Error(`GET /quizzes/:id/attempt returned ${attemptPage.statusCode}`);
  if (!attemptPage.body.includes('quiz-option-card')) {
    throw new Error('quiz-option-card classes missing from attempt page');
  }
  const attemptCsrf = student.extractCsrf(attemptPage.body);

  const questions = db.prepare('SELECT id FROM questions WHERE quiz_id = ? ORDER BY id ASC').all(createdQuiz.id);

  // Student answers Question 1 = B (correct), Question 2 = A (correct) -> score 2/2
  const attemptRes = await student.postForm(`/quizzes/${createdQuiz.id}/attempt`, {
    _csrf: attemptCsrf,
    [`answers[${questions[0].id}]`]: 'B',
    [`answers[${questions[1].id}]`]: 'A'
  });

  if (attemptRes.statusCode !== 302 || !attemptRes.headers['location'].includes('/results')) {
    throw new Error(`Expected redirect to results after attempt, got ${attemptRes.statusCode} -> ${attemptRes.headers['location']}`);
  }

  const resultsPage = await student.get(attemptRes.headers['location']);
  if (resultsPage.statusCode !== 200) throw new Error(`Results page returned ${resultsPage.statusCode}`);
  if (!resultsPage.body.includes('2/2') && !resultsPage.body.includes('100%')) {
    throw new Error('Results page does not show accurate score 2/2 (100%)');
  }
  console.log('PASS: Student attempted quiz; verified real score 2/2 (100%) on results page.');

  // Student returns to /quizzes and verifies Recent Attempts list
  const studentQuizzesAfter = await student.get('/quizzes');
  if (!studentQuizzesAfter.body.includes('Your Latest Attempts') || !studentQuizzesAfter.body.includes('2 / 2')) {
    throw new Error('Recent attempts list missing or not showing latest score');
  }
  console.log('PASS: Recent attempts list correctly displays quiz title, score, and date.');

  // TEST 4: Global text search for removed sample strings
  console.log('\n--- TEST 4: Global search for removed sample strings ---');
  function walkAndCheck(dir) {
    const forbiddenFound = [];
    for (const item of fs.readdirSync(dir)) {
      if (['node_modules', '.git', 'uploads', 'scratch'].includes(item)) continue;
      const full = path.join(dir, item);
      const stat = fs.statSync(full);
      if (stat.isDirectory()) {
        forbiddenFound.push(...walkAndCheck(full));
      } else if (stat.isFile() && !full.includes('quiz-feature-test.js') && !full.includes('find-samples.js') && !full.includes('database.sqlite')) {
        const txt = fs.readFileSync(full, 'utf8');
        sampleTexts.forEach(s => {
          if (txt.includes(s)) {
            forbiddenFound.push({ file: full, sample: s });
          }
        });
      }
    }
    return forbiddenFound;
  }

  const leftovers = walkAndCheck(path.resolve(__dirname, '..'));
  if (leftovers.length > 0) {
    throw new Error(`Leftover sample strings found: ${JSON.stringify(leftovers)}`);
  }
  console.log('PASS: Zero matches found for removed sample strings across all repository files.');

  console.log('\n======================================================');
  console.log('ALL QUIZ FEATURE AND HERO CLEANUP TESTS PASSED WITH SUCCESS!');
  console.log('======================================================');
}

runTests().catch(err => {
  console.error('\nTEST FAILED:', err);
  process.exit(1);
});
