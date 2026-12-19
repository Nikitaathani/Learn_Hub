import { useConfig } from '../../context/ConfigContext';

export default function PrivacyPolicy() {
  const { departmentName, departmentShort, institutionName, institutionCity } = useConfig();

  return (
    <main style={{ padding: '48px 0' }}>
      <div className="container">
        <div style={{ maxWidth: '800px', margin: '0 auto' }}>
          <h1 style={{ fontSize: '2rem', marginBottom: '8px' }}>Privacy Policy</h1>
          <p style={{ color: 'var(--color-text-muted)', fontSize: '0.875rem', marginBottom: '32px' }}>Effective date: November 20, 2026</p>

          <div className="card">
            <h2 style={{ fontSize: '1.25rem' }}>1. Introduction and Project Operator</h2>
            <p>
              LearnHub is an academic resource management platform operated by the LearnHub student project team, {departmentName} ({departmentShort}), {institutionName}, {institutionCity}.
            </p>
            <p style={{ padding: '12px', backgroundColor: 'var(--color-bg)', borderLeft: '3px solid var(--color-primary)', fontSize: '0.875rem' }}>
              <strong>Student Project Notice:</strong> LearnHub is an independent academic coursework project. It is not an official website, service, or publication of {institutionName}.
            </p>

            <h2 style={{ fontSize: '1.25rem', marginTop: '24px' }}>2. Personal Data We Collect</h2>
            <p>We collect only the information strictly necessary to operate the academic resource platform:</p>
            <ul>
              <li><strong>Identity and Contact Information:</strong> Your full name, college email address, and assigned academic role (student or teacher). Email addresses are used for account identification and authentication.</li>
              <li><strong>Authentication Credentials:</strong> Passwords stored strictly as salted, one-way cryptographic hashes using bcrypt. We never store plain text passwords.</li>
              <li><strong>Academic Uploads:</strong> For teachers and administrators, files, document titles, descriptions, subject associations, semester tags, and topic metadata submitted to the system.</li>
              <li><strong>Quiz Records:</strong> Quiz attempts, individual question selections, automated completion scores, and timestamps.</li>
            </ul>

            <h2 style={{ fontSize: '1.25rem', marginTop: '24px' }}>3. Purpose of Data Processing</h2>
            <p>Your data is processed exclusively for the following academic purposes:</p>
            <ul>
              <li>Authenticating your user account and determining role-based access permissions.</li>
              <li>Displaying uploaded study materials to authorized students and faculty of the {departmentShort}.</li>
              <li>Conducting administrative moderation of materials to ensure syllabus relevance and academic honesty.</li>
              <li>Computing and presenting quiz self-assessment results and progress histories.</li>
              <li>Preventing abuse, repeated failed login attempts, and unauthorized uploads.</li>
            </ul>

            <h2 style={{ fontSize: '1.25rem', marginTop: '24px' }}>4. Session Cookies</h2>
            <p>
              LearnHub uses httpOnly session cookies to keep you securely logged in. These cookies contain an encrypted session identifier that maps to a server-side session stored in our database. We do not use third-party analytics cookies, advertising trackers, or tracking pixels.
            </p>

            <h2 style={{ fontSize: '1.25rem', marginTop: '24px' }}>5. Data Retention</h2>
            <p>
              Account information and academic uploads are retained for the duration of the active academic term and project lifecycle. When an account is deactivated by an administrator, the account can no longer log in. If an account is deleted, associated uploaded files and quiz attempt records are removed or disassociated in accordance with database integrity constraints.
            </p>

            <h2 style={{ fontSize: '1.25rem', marginTop: '24px' }}>6. User Rights</h2>
            <p>Under educational data protection practices, you have the right to:</p>
            <ul>
              <li>Access the personal records and uploaded files associated with your account.</li>
              <li>Request correction of inaccurate personal details or academic metadata.</li>
              <li>Request deletion of your account and personal uploads.</li>
              <li>Review your historical quiz attempts and associated scores.</li>
            </ul>

            <h2 style={{ fontSize: '1.25rem', marginTop: '24px' }}>7. Data Security</h2>
            <p>
              Uploaded documents are stored in a private directory located outside the public web server directory. Access to all downloads requires active authentication and an approved resource status. We enforce HTTP security headers, rate limiting on authentication routes, parameterized database queries, and CSRF protection tokens on all forms.
            </p>

            <h2 style={{ fontSize: '1.25rem', marginTop: '24px' }}>8. Contact Information</h2>
            <p>
              For privacy inquiries, account correction requests, or data removal, please contact the student project team at:
              <br />
              <strong>contact@example.com</strong>
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
