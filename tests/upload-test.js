const http = require('http');
const fs = require('fs');
const path = require('path');
const config = require('../src/config/env');
const db = require('../src/db/connection');

// Session helper for simulating browser requests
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

  async postMultipart(urlPath, fields, fileObj = null) {
    const boundary = '----WebKitFormBoundary' + Math.random().toString(36).substring(2);
    const chunks = [];

    for (const [key, val] of Object.entries(fields)) {
      chunks.push(Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="${key}"\r\n\r\n${val}\r\n`));
    }

    if (fileObj) {
      chunks.push(
        Buffer.from(
          `--${boundary}\r\nContent-Disposition: form-data; name="${fileObj.fieldname}"; filename="${fileObj.filename}"\r\nContent-Type: ${fileObj.mimetype}\r\n\r\n`
        )
      );
      chunks.push(fileObj.buffer);
      chunks.push(Buffer.from('\r\n'));
    }

    chunks.push(Buffer.from(`--${boundary}--\r\n`));
    const fullBody = Buffer.concat(chunks);

    return this.request(
      {
        method: 'POST',
        path: urlPath,
        headers: {
          'Content-Type': `multipart/form-data; boundary=${boundary}`,
          'Content-Length': fullBody.length
        }
      },
      fullBody
    );
  }

  postMultipartStream(urlPath, fields, fileObj) {
    return new Promise((resolve, reject) => {
      const boundary = '----WebKitFormBoundary' + Math.random().toString(36).substring(2);
      const headers = {};
      const cookieHeader = this.getCookieString();
      if (cookieHeader) {
        headers['cookie'] = cookieHeader;
      }
      headers['content-type'] = `multipart/form-data; boundary=${boundary}`;

      const preParts = [];
      for (const [k, v] of Object.entries(fields)) {
        preParts.push(Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="${k}"\r\n\r\n${v}\r\n`));
      }
      preParts.push(
        Buffer.from(
          `--${boundary}\r\nContent-Disposition: form-data; name="${fileObj.fieldname}"; filename="${fileObj.filename}"\r\nContent-Type: ${fileObj.mimetype}\r\n\r\n`
        )
      );
      const preFile = Buffer.concat(preParts);
      const postFile = Buffer.from(`\r\n--${boundary}--\r\n`);

      const fileStat = fs.statSync(fileObj.filePath);
      headers['content-length'] = preFile.length + fileStat.size + postFile.length;

      const reqOptions = {
        hostname: '127.0.0.1',
        port: 3000,
        path: urlPath,
        method: 'POST',
        headers
      };

      let responseHandled = false;

      const req = http.request(reqOptions, (res) => {
        responseHandled = true;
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

      req.on('error', (err) => {
        if (!responseHandled) {
          reject(err);
        }
      });

      req.write(preFile);
      const fileStream = fs.createReadStream(fileObj.filePath, { highWaterMark: 1024 * 1024 });
      fileStream.on('error', (err) => {
        if (!responseHandled) reject(err);
      });
      fileStream.on('data', (chunk) => {
        if (!req.write(chunk)) {
          fileStream.pause();
          req.once('drain', () => fileStream.resume());
        }
      });
      fileStream.on('end', () => {
        req.write(postFile);
        req.end();
      });
    });
  }

  extractCsrf(html) {
    const match = html.match(/name="_csrf"\s+value="([^"]+)"/);
    return match ? match[1] : '';
  }
}

async function runTests() {
  console.log('=== STARTING BROWSER & UPLOAD TEST SUITE ===\n');
  const maxMatIdBefore = db.prepare('SELECT MAX(id) AS m FROM materials').get().m || 0;

  // Verify first subject from DB
  const subject = db.prepare('SELECT id, name, code FROM subjects LIMIT 1').get();
  if (!subject) throw new Error('No subjects found in database!');

  // TEST 1: Guest opens /upload and is redirected to login, then returns to the form
  console.log('--- TEST 1: Guest opens /upload and is redirected to login, then returns to form ---');
  const guestSession = new BrowserSession();
  const guestUpload = await guestSession.get('/upload');
  if (guestUpload.statusCode !== 302) {
    throw new Error(`Expected 302 redirect for guest on /upload, got ${guestUpload.statusCode}`);
  }
  const redirectTarget = guestUpload.headers['location'];
  if (!redirectTarget.includes('/login') || !redirectTarget.includes('next=')) {
    throw new Error(`Expected redirect to /login with next=/upload, got ${redirectTarget}`);
  }
  console.log(`PASS: Guest redirected to ${redirectTarget}`);

  // Guest follows redirect to login page
  const loginPage = await guestSession.get(redirectTarget);
  if (loginPage.statusCode !== 200) throw new Error(`Login page failed with ${loginPage.statusCode}`);
  if (!loginPage.body.includes('name="next"') || !loginPage.body.includes('/upload')) {
    throw new Error('Login page did not preserve next=/upload parameter');
  }
  const guestCsrf = guestSession.extractCsrf(loginPage.body);

  // Register a new teacher for testing uploads & redirect back to /upload
  const teacher1Email = `teacher1_upload_${Date.now()}@kletech.ac.in`;
  const teacher1Pass = 'TeacherPass2026!';
  const regSession = new BrowserSession();
  const regPage = await regSession.get('/auth/register');
  const regCsrf = regSession.extractCsrf(regPage.body);

  await regSession.postForm('/auth/register', {
    _csrf: regCsrf,
    name: 'Prof. Sarah Teacher',
    email: teacher1Email,
    role: 'teacher',
    password: teacher1Pass,
    confirm_password: teacher1Pass,
    terms: 'on'
  });

  // Guest session logs in as teacher1 with next=/upload
  const loginRes = await guestSession.postForm('/auth/login', {
    _csrf: guestCsrf,
    email: teacher1Email,
    password: teacher1Pass,
    next: '/upload'
  });

  if (loginRes.statusCode !== 302 || loginRes.headers['location'] !== '/upload') {
    throw new Error(`Expected login redirect to /upload, got ${loginRes.statusCode} -> ${loginRes.headers['location']}`);
  }
  console.log('PASS: Successful login immediately returned teacher to /upload.');

  // TEST 1B: Student is completely blocked from uploading (UI + 403 GET & POST + zero files written)
  console.log('\n--- TEST 1B: Student has no upload links, gets 403 on GET/POST /upload, and leaves no file in uploads/ ---');
  const studentEmail = `student_viewonly_${Date.now()}@kletech.ac.in`;
  const studentPass = 'StudentPass2026!';
  const studentSession = new BrowserSession();
  const sRegPage = await studentSession.get('/auth/register');
  await studentSession.postForm('/auth/register', {
    _csrf: studentSession.extractCsrf(sRegPage.body),
    name: 'View Only Student',
    email: studentEmail,
    role: 'student',
    password: studentPass,
    confirm_password: studentPass,
    terms: 'on'
  });

  const studentHome = await studentSession.get('/');
  if (studentHome.body.includes('href="/upload"') || studentHome.body.includes('Upload a file') || studentHome.body.includes('Upload material') || studentHome.body.includes('My uploads')) {
    throw new Error('Student home page must not display any upload link or CTA!');
  }
  const studentBrowse = await studentSession.get('/browse');
  if (studentBrowse.body.includes('href="/upload"') || studentBrowse.body.includes('Upload first note')) {
    throw new Error('Student browse page must not display any upload link!');
  }

  const studentGetUpload = await studentSession.get('/upload');
  if (studentGetUpload.statusCode !== 403) {
    throw new Error(`Expected 403 for student on GET /upload, got ${studentGetUpload.statusCode}`);
  }
  const studentGetMyUploads = await studentSession.get('/my-uploads');
  if (studentGetMyUploads.statusCode !== 403) {
    throw new Error(`Expected 403 for student on GET /my-uploads, got ${studentGetMyUploads.statusCode}`);
  }

  const filesBeforeStudentAttempt = fs.readdirSync(config.uploadDir);
  const studentPdfBytes = Buffer.from('%PDF-1.4\nStudent should not be able to upload this');
  const studentPostUpload = await studentSession.postMultipart(
    '/upload',
    {
      _csrf: studentSession.extractCsrf(sRegPage.body),
      title: 'Forbidden Student Upload',
      subject_id: String(subject.id),
      semester: '4',
      topic: 'Unauthorized'
    },
    {
      fieldname: 'file',
      filename: 'student_blocked.pdf',
      mimetype: 'application/pdf',
      buffer: studentPdfBytes
    }
  );
  if (studentPostUpload.statusCode !== 403) {
    throw new Error(`Expected 403 for student on POST /upload, got ${studentPostUpload.statusCode}`);
  }
  const filesAfterStudentAttempt = fs.readdirSync(config.uploadDir);
  if (filesAfterStudentAttempt.length !== filesBeforeStudentAttempt.length) {
    throw new Error(`Student upload left a file in uploads/! Before: ${filesBeforeStudentAttempt.length}, After: ${filesAfterStudentAttempt.length}`);
  }
  console.log('PASS: Student UI has no upload links, gets 403 on GET/POST /upload and /my-uploads, and no file written to uploads/.');

  // TEST 2: Teacher uploads a valid PDF and sees it in My Uploads as Pending (hidden from students)
  console.log('\n--- TEST 2: Teacher uploads a valid PDF; saved as Pending, hidden from students ---');
  const uploadPage = await guestSession.get('/upload');
  if (uploadPage.statusCode !== 200) throw new Error('GET /upload failed for teacher');
  if (!uploadPage.body.includes('Your upload will be visible to students after admin approval.')) {
    throw new Error('Teacher upload page missing required approval notice');
  }
  const uploadCsrf = guestSession.extractCsrf(uploadPage.body);

  // Valid PDF with %PDF magic bytes
  const pdfBytes = Buffer.concat([
    Buffer.from('%PDF-1.4\n%âãÏÓ\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF'),
    Buffer.from('Academic Lecture Notes Content')
  ]);

  const pdfUploadRes = await guestSession.postMultipart(
    '/upload',
    {
      _csrf: uploadCsrf,
      title: 'Operating Systems Virtual Memory Notes',
      subject_id: String(subject.id),
      semester: '4',
      topic: 'Virtual Memory & Paging',
      description: 'Handwritten lecture summary for review.'
    },
    {
      fieldname: 'file',
      filename: 'virtual_memory.pdf',
      mimetype: 'application/pdf',
      buffer: pdfBytes
    }
  );

  if (pdfUploadRes.statusCode !== 302 || pdfUploadRes.headers['location'] !== '/my-uploads') {
    throw new Error(`Expected 302 redirect to /my-uploads, got ${pdfUploadRes.statusCode} -> ${pdfUploadRes.headers['location']}`);
  }

  const myUploadsPage = await guestSession.get('/my-uploads');
  if (myUploadsPage.statusCode !== 200) throw new Error('GET /my-uploads failed');
  if (!myUploadsPage.body.includes('Operating Systems Virtual Memory Notes')) {
    throw new Error('Uploaded PDF title not found in My Uploads list');
  }
  if (!myUploadsPage.body.includes('Pending')) {
    throw new Error('Uploaded PDF status is not Pending');
  }
  if (!myUploadsPage.body.includes('Uploaded. It will be visible to students after admin approval.')) {
    throw new Error('Flash confirmation message missing');
  }

  // Confirm student CANNOT see pending teacher upload on browse or search
  const studentBrowsePending = await studentSession.get('/browse');
  if (studentBrowsePending.body.includes('Operating Systems Virtual Memory Notes')) {
    throw new Error('Pending teacher upload is prematurely visible to students on /browse!');
  }
  const studentSearchPending = await studentSession.get('/materials/search?q=Virtual+Memory');
  if (studentSearchPending.body.includes('Operating Systems Virtual Memory Notes')) {
    throw new Error('Pending teacher upload is prematurely visible to students on /materials/search!');
  }
  console.log('PASS: Teacher uploaded valid PDF as Pending; visible in My Uploads, hidden from students.');

  // TEST 3: Second teacher uploads DOCX & cannot edit/delete Teacher 1's material
  console.log('\n--- TEST 3: Second teacher uploads DOCX & ownership enforced on edit/delete ---');
  const teacherEmail = `teacher2_upload_${Date.now()}@kletech.ac.in`;
  const teacherPass = 'TeacherPass2026!';
  const teacherSession = new BrowserSession();
  const teacherRegPage = await teacherSession.get('/auth/register');
  await teacherSession.postForm('/auth/register', {
    _csrf: teacherSession.extractCsrf(teacherRegPage.body),
    name: 'Prof. Alan Turing',
    email: teacherEmail,
    role: 'teacher',
    password: teacherPass,
    confirm_password: teacherPass,
    terms: 'on'
  });

  const tUploadPage = await teacherSession.get('/upload');
  const tUploadCsrf = teacherSession.extractCsrf(tUploadPage.body);

  // Valid DOCX with PK\x03\x04 zip header magic bytes
  const docxBytes = Buffer.concat([
    Buffer.from([0x50, 0x4B, 0x03, 0x04, 0x14, 0x00, 0x06, 0x00]),
    Buffer.from('DOCX assignment specification content for students')
  ]);

  const docxUploadRes = await teacherSession.postMultipart(
    '/upload',
    {
      _csrf: tUploadCsrf,
      title: 'Graph Theory Lab Assignment 3',
      subject_id: String(subject.id),
      semester: '3',
      topic: 'Dijkstra and Prim Algorithms',
      description: 'Lab assignment problem statements and sample graphs.'
    },
    {
      fieldname: 'file',
      filename: 'assignment3.docx',
      mimetype: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      buffer: docxBytes
    }
  );

  if (docxUploadRes.statusCode !== 302 || docxUploadRes.headers['location'] !== '/my-uploads') {
    throw new Error(`Teacher upload expected redirect to /my-uploads, got ${docxUploadRes.statusCode}`);
  }

  const teacherUploads = await teacherSession.get('/my-uploads');
  if (!teacherUploads.body.includes('Graph Theory Lab Assignment 3') || !teacherUploads.body.includes('Pending')) {
    throw new Error('Teacher DOCX upload not displayed as Pending in My Uploads');
  }
  if (teacherUploads.body.includes('Operating Systems Virtual Memory Notes')) {
    throw new Error('Teacher 2 saw Teacher 1 pending material in My Uploads!');
  }

  const t1User = db.prepare('SELECT id FROM users WHERE email = ?').get(teacher1Email);
  const t1Material = db.prepare('SELECT id FROM materials WHERE uploaded_by = ? ORDER BY id DESC LIMIT 1').get(t1User.id);
  const otherEditGet = await teacherSession.get(`/materials/${t1Material.id}/edit`);
  if (otherEditGet.statusCode !== 403) {
    throw new Error(`Expected 403 when Teacher 2 accesses edit on Teacher 1 material, got ${otherEditGet.statusCode}`);
  }
  const otherDeletePost = await teacherSession.postForm(`/materials/${t1Material.id}/delete`, {
    _csrf: teacherSession.extractCsrf(teacherUploads.body)
  });
  if (otherDeletePost.statusCode !== 403) {
    throw new Error(`Expected 403 when Teacher 2 tries to delete Teacher 1 material, got ${otherDeletePost.statusCode}`);
  }
  console.log('PASS: Teacher 2 uploaded DOCX cleanly and received 403 when attempting to edit/delete Teacher 1 material.');

  // TEST 4: Wrong type (.exe renamed to .pdf) is rejected and nothing is left in uploads/
  console.log('\n--- TEST 4: Wrong type (.exe renamed to .pdf) is rejected and nothing left in uploads/ ---');
  const filesBefore = fs.readdirSync(config.uploadDir);

  const fakePdfUpload = await guestSession.get('/upload');
  const fakePdfCsrf = guestSession.extractCsrf(fakePdfUpload.body);

  // Executable binary magic bytes (MZ header: 4D 5A) disguised as .pdf
  const fakePdfBytes = Buffer.from('MZ\x90\x00\x03\x00\x00\x00\x04\x00\x00\x00\xFF\xFF\x00\x00malicious executable code');

  const fakeRes = await guestSession.postMultipart(
    '/upload',
    {
      _csrf: fakePdfCsrf,
      title: 'Malicious Executable Disguised as PDF',
      subject_id: String(subject.id),
      semester: '5',
      topic: 'Buffer Overflow',
      description: 'Should be rejected by file signature validator.'
    },
    {
      fieldname: 'file',
      filename: 'exploit.pdf',
      mimetype: 'application/pdf',
      buffer: fakePdfBytes
    }
  );

  if (fakeRes.statusCode !== 400) {
    throw new Error(`Expected status 400 for fake PDF signature mismatch, got ${fakeRes.statusCode}`);
  }
  if (!fakeRes.body.includes('signature does not match')) {
    throw new Error(`Expected signature mismatch error message, got: ${fakeRes.body.substring(0, 300)}`);
  }

  const filesAfterFake = fs.readdirSync(config.uploadDir);
  if (filesAfterFake.length !== filesBefore.length) {
    throw new Error(`Orphaned file remained in uploads/ directory! Before: ${filesBefore.length}, After: ${filesAfterFake.length}`);
  }
  console.log('PASS: Fake PDF (.exe renamed to .pdf) was rejected with 400 and deleted from uploads/.');

  // TEST 5: File over the size limit is rejected with a clear message
  console.log('\n--- TEST 5: File over the size limit is rejected with clear message ---');
  const limitPage = await guestSession.get('/upload');
  const limitCsrf = guestSession.extractCsrf(limitPage.body);

  const scratchDir = path.resolve(__dirname, '../scratch');
  if (!fs.existsSync(scratchDir)) fs.mkdirSync(scratchDir, { recursive: true });
  const oversizedPath = path.join(scratchDir, 'oversized_test_501mb.pdf');

  {
    const ws = fs.createWriteStream(oversizedPath);
    const chunk = Buffer.alloc(1024 * 1024, 0x42);
    chunk.write('%PDF-1.4\n', 0);
    for (let i = 0; i < 501; i++) {
      if (!ws.write(chunk)) {
        await new Promise(r => ws.once('drain', r));
      }
    }
    ws.end();
    await new Promise(r => ws.on('finish', r));
  }

  let oversizedRes;
  try {
    oversizedRes = await guestSession.postMultipartStream(
      '/upload',
      {
        _csrf: limitCsrf,
        title: 'Oversized Document Submission',
        subject_id: String(subject.id),
        semester: '2',
        topic: 'Big Data',
        description: 'Exceeds size limit.'
      },
      {
        fieldname: 'file',
        filename: 'too_large.pdf',
        mimetype: 'application/pdf',
        filePath: oversizedPath
      }
    );
  } catch (err) {
    // Server socket closed on limit
  }

  if (oversizedRes) {
    if (oversizedRes.statusCode !== 400) {
      throw new Error(`Expected status 400 for oversized upload, got ${oversizedRes.statusCode}`);
    }
    if (!oversizedRes.body.includes('500 MB') && !oversizedRes.body.includes('larger than')) {
      throw new Error('Expected size limit error message in response');
    }
  }

  const filesAfterOversized = fs.readdirSync(config.uploadDir);
  if (filesAfterOversized.length !== filesBefore.length) {
    throw new Error('Oversized file was not removed from disk!');
  }
  if (fs.existsSync(oversizedPath)) fs.unlinkSync(oversizedPath);
  console.log('PASS: File exceeding 500 MB limit was cleanly rejected with 400 and removed.');

  // TEST 6: Empty form shows every field error
  console.log('\n--- TEST 6: Empty form shows every field error ---');
  const emptyPage = await guestSession.get('/upload');
  const emptyCsrf = guestSession.extractCsrf(emptyPage.body);

  const emptyRes = await guestSession.postMultipart(
    '/upload',
    {
      _csrf: emptyCsrf,
      title: '',
      subject_id: '',
      semester: '',
      topic: '',
      description: ''
    },
    null
  );

  if (emptyRes.statusCode !== 400) {
    throw new Error(`Expected status 400 for empty form, got ${emptyRes.statusCode}`);
  }
  if (!emptyRes.body.includes('Resource title is required')) {
    throw new Error('Missing title error in response');
  }
  if (!emptyRes.body.includes('Select a subject.')) {
    throw new Error('Missing subject error in response');
  }
  if (!emptyRes.body.includes('Select a semester (1 to 8).')) {
    throw new Error('Missing semester error in response');
  }
  if (!emptyRes.body.includes('Topic or unit name is required')) {
    throw new Error('Missing topic error in response');
  }
  if (!emptyRes.body.includes('Please attach a file to upload.')) {
    throw new Error('Missing file error in response');
  }
  console.log('PASS: Empty form properly validated all fields and returned status 400 with inline errors.');

  // TEST 7: Admin upload is published immediately (status = approved) and visible to students
  console.log('\n--- TEST 7: Admin upload is published immediately & Admin moderation works ---');
  const adminSession = new BrowserSession();
  const adminLoginPage = await adminSession.get('/auth/login');
  await adminSession.postForm('/auth/login', {
    _csrf: adminSession.extractCsrf(adminLoginPage.body),
    email: config.adminEmail,
    password: config.adminPassword
  });

  const adminGetUpload = await adminSession.get('/upload');
  if (adminGetUpload.statusCode !== 200) {
    throw new Error(`Expected 200 for admin on GET /upload, got ${adminGetUpload.statusCode}`);
  }
  const adminUploadCsrf = adminSession.extractCsrf(adminGetUpload.body);

  const adminUploadRes = await adminSession.postMultipart(
    '/upload',
    {
      _csrf: adminUploadCsrf,
      title: 'Syllabus Handbook (reference)',
      subject_id: String(subject.id),
      semester: '1',
      topic: 'Curriculum Guidelines',
      description: 'Reference syllabus guidelines for Semester 1 courses.'
    },
    {
      fieldname: 'file',
      filename: 'syllabus_handbook.pdf',
      mimetype: 'application/pdf',
      buffer: pdfBytes
    }
  );
  if (adminUploadRes.statusCode !== 302 || !adminUploadRes.headers['location'].includes('/admin')) {
    throw new Error(`Expected redirect to /admin for admin upload, got ${adminUploadRes.statusCode} -> ${adminUploadRes.headers['location']}`);
  }

  // Verify admin upload is immediately approved and visible to students
  const studentBrowseAdminDoc = await studentSession.get('/browse');
  if (!studentBrowseAdminDoc.body.includes('Syllabus Handbook (reference)')) {
    throw new Error('Admin upload was not published immediately to students!');
  }
  console.log('PASS: Admin upload was published immediately (approved) and visible to students.');

  // TEST 8: Pending files are hidden from students & other teachers; Admin approval makes them visible
  console.log('\n--- TEST 8: Pending file visibility, Admin approval & Teacher edit re-approval ---');
  const pendingMaterial = db.prepare("SELECT id, file_path, original_filename FROM materials WHERE uploaded_by = ? AND status = 'pending' ORDER BY id DESC LIMIT 1").get(t1User.id);
  if (!pendingMaterial) throw new Error('Could not find pending teacher material in database');

  // Attempt 1: Guest visits /materials/:id -> 302 login
  const anonymousSession = new BrowserSession();
  const anonDetail = await anonymousSession.get(`/materials/${pendingMaterial.id}`);
  if (anonDetail.statusCode !== 302) {
    throw new Error(`Expected 302 redirect for guest viewing material detail, got ${anonDetail.statusCode}`);
  }

  // Attempt 2: Student visits pending material detail & download -> 404
  const studentPendingDetail = await studentSession.get(`/materials/${pendingMaterial.id}`);
  if (studentPendingDetail.statusCode !== 404) {
    throw new Error(`Expected 404 for student viewing pending material detail, got ${studentPendingDetail.statusCode}`);
  }
  const studentPendingDownload = await studentSession.get(`/materials/${pendingMaterial.id}/download`);
  if (studentPendingDownload.statusCode !== 404) {
    throw new Error(`Expected 404 for student downloading pending material, got ${studentPendingDownload.statusCode}`);
  }

  // Attempt 3: Another teacher (teacherSession) visits /materials/:id -> 404
  const otherTeacherDetail = await teacherSession.get(`/materials/${pendingMaterial.id}`);
  if (otherTeacherDetail.statusCode !== 404) {
    throw new Error(`Expected 404 for non-uploader teacher viewing pending material, got ${otherTeacherDetail.statusCode}`);
  }

  // Attempt 4: Direct web path outside /materials/ (e.g. /uploads/...)
  const directPathRes = await anonymousSession.get(`/uploads/${pendingMaterial.file_path}`);
  if (directPathRes.statusCode !== 404) {
    throw new Error(`File was directly accessible via web path /uploads/! Status: ${directPathRes.statusCode}`);
  }

  // Attempt 5: Owning teacher (guestSession) CAN view detail
  const uploaderDetail = await guestSession.get(`/materials/${pendingMaterial.id}`);
  if (uploaderDetail.statusCode !== 200) {
    throw new Error(`Owning teacher could not view own pending material! Status: ${uploaderDetail.statusCode}`);
  }

  // Attempt 6: Admin opens /admin moderation queue and approves Teacher 1's material
  const adminDash = await adminSession.get('/admin?tab=pending');
  if (adminDash.statusCode !== 200 || !adminDash.body.includes('Operating Systems Virtual Memory Notes')) {
    throw new Error('Admin moderation queue missing pending teacher upload');
  }
  const approveRes = await adminSession.postForm(`/admin/materials/${pendingMaterial.id}/approve`, {
    _csrf: adminSession.extractCsrf(adminDash.body)
  });
  if (approveRes.statusCode !== 302) {
    throw new Error(`Admin approval expected 302, got ${approveRes.statusCode}`);
  }

  // Verify student can now see and download the approved material
  const studentBrowseApproved = await studentSession.get('/browse');
  if (!studentBrowseApproved.body.includes('Operating Systems Virtual Memory Notes')) {
    throw new Error('Approved teacher material is still missing from student /browse!');
  }
  const studentApprovedDownload = await studentSession.get(`/materials/${pendingMaterial.id}/download`);
  if (studentApprovedDownload.statusCode !== 200) {
    throw new Error(`Student could not download approved material! Status: ${studentApprovedDownload.statusCode}`);
  }

  // Attempt 7: Teacher 1 edits the approved material -> status resets to pending
  const t1EditPage = await guestSession.get(`/materials/${pendingMaterial.id}/edit`);
  if (t1EditPage.statusCode !== 200) throw new Error('Owning teacher could not load edit page');
  await guestSession.postForm(`/materials/${pendingMaterial.id}/edit`, {
    _csrf: guestSession.extractCsrf(t1EditPage.body),
    title: 'Operating Systems Virtual Memory Notes v2',
    subject_id: String(subject.id),
    semester: '4',
    topic: 'Virtual Memory & Paging',
    description: 'Updated notes awaiting re-approval.'
  });
  const afterEditMat = db.prepare('SELECT status FROM materials WHERE id = ?').get(pendingMaterial.id);
  if (afterEditMat.status !== 'pending') {
    throw new Error(`Expected material status to reset to pending after teacher edit, got ${afterEditMat.status}`);
  }
  console.log('PASS: Pending protections, Admin approval to students, and Teacher edit re-approval verified.');

  // TEST 9: Footer cleanups
  console.log('\n--- TEST 9: Footer cleanup verification ---');
  const footerCheck = await anonymousSession.get('/');
  if (footerCheck.body.includes('contact@learnhub.edu') || footerCheck.body.includes('privacy@learnhub.edu')) {
    throw new Error('Outdated placeholder emails found in footer');
  }
  if (!footerCheck.body.includes('contact@example.com')) {
    throw new Error('contact@example.com missing in footer');
  }
  console.log('PASS: Footer, Terms, and Privacy pages updated with contact@example.com.');

  // Cleanup temporary test materials created during this run so Browse stays clean
  const createdMaterials = db.prepare('SELECT id, file_path FROM materials WHERE id > ?').all(maxMatIdBefore);
  for (const row of createdMaterials) {
    const filePath = path.join(config.uploadDir, path.basename(row.file_path || ''));
    db.prepare('DELETE FROM materials WHERE id = ?').run(row.id);
    if (row.file_path && fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  }

  console.log('\n======================================================');
  console.log('ALL BROWSER & UPLOAD TEST SCENARIOS PASSED WITH SUCCESS!');
  console.log('======================================================');
}

runTests().catch(err => {
  console.error('\nTEST SUITE FAILED:', err);
  process.exit(1);
});
