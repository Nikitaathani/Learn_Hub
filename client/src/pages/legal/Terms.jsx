import { useConfig } from '../../context/ConfigContext';

export default function Terms() {
  const { departmentName, departmentShort, institutionName, institutionCity, maxFileSizeMb } = useConfig();
  const maxMb = maxFileSizeMb || 500;

  return (
    <main style={{ padding: '48px 0' }}>
      <div className="container">
        <div style={{ maxWidth: '800px', margin: '0 auto' }}>
          <h1 style={{ fontSize: '2rem', marginBottom: '8px' }}>Terms and Conditions</h1>
          <p style={{ color: 'var(--color-text-muted)', fontSize: '0.875rem', marginBottom: '32px' }}>Effective date: November 20, 2026</p>

          <div className="card">
            <h2 style={{ fontSize: '1.25rem' }}>1. Eligibility and Operator Context</h2>
            <p>
              LearnHub is operated by the LearnHub student project team from the {departmentName} ({departmentShort}) at {institutionName}, {institutionCity}.
            </p>
            <p style={{ padding: '12px', backgroundColor: 'var(--color-bg)', borderLeft: '3px solid var(--color-primary)', fontSize: '0.875rem' }}>
              <strong>Student Project Disclaimer:</strong> LearnHub is an independent academic project developed for coursework evaluation. It is not an official website, service, or publication of {institutionName}.
            </p>
            <p>
              The platform is intended strictly for enrolled students and faculty members of {institutionName}. Registration and access are restricted to current students and staff of {institutionName} with a valid @kletech.ac.in email address. By creating an account, you confirm that your registration details are truthful and accurate.
            </p>

            <h2 style={{ fontSize: '1.25rem', marginTop: '24px' }}>2. Academic Integrity and Upload Rules</h2>
            <p>
              Users must follow their university's academic integrity rules and institutional code of conduct at all times. Material uploading is restricted to teachers and administrators; students may view and download approved materials. When sharing notes, question papers, or media, uploaders agree:
            </p>
            <ul>
              <li>Previous question papers and academic resources may be shared only if the department permits it.</li>
              <li>You may only upload materials that you personally authored or for which you have explicit academic permission to share.</li>
              <li>You must not upload copyrighted textbooks, paid subscription solution sets, confidential assessment keys, or materials violating copyright law.</li>
              <li>You must not upload malicious files, executable scripts, offensive content, or unauthorized student private records.</li>
              <li>Accepted upload formats are restricted to PDF, DOC/DOCX, PPT/PPTX, JPG, PNG, and MP4 files within configured file size limits (up to {maxMb} MB per file).</li>
            </ul>

            <h2 style={{ fontSize: '1.25rem', marginTop: '24px' }}>3. Administrative Moderation and Immediate Removal Rights</h2>
            <p>
              All submitted materials initially enter a pending queue and are not visible in search, browse, or download listings until reviewed. The platform administrator maintains the unreserved right to:
            </p>
            <ul>
              <li>Approve or reject any submission based on syllabus relevance, quality, or academic integrity.</li>
              <li>Remove any uploaded material at any time without prior notice.</li>
              <li>Provide written rejection reasons communicated to the uploader.</li>
              <li>Edit metadata such as subject, topic, or title to maintain catalog accuracy.</li>
            </ul>

            <h2 style={{ fontSize: '1.25rem', marginTop: '24px' }}>4. Account Responsibility and Deactivation</h2>
            <p>
              You are responsible for safeguarding your login credentials with a password of at least 8 characters. Administrators reserve the right to deactivate any account that violates academic integrity rules or engages in unauthorized activity. Deactivated accounts cannot sign in.
            </p>

            <h2 style={{ fontSize: '1.25rem', marginTop: '24px' }}>5. Disclaimer of Accuracy and Warranty</h2>
            <p>
              All study materials, previous question papers, lecture notes, and quizzes are provided on an "as is" and "as available" basis. LearnHub and its student developers do not warrant or guarantee the complete correctness, pedagogical completeness, or syllabus currency of user-contributed notes. Students must verify critical formulas and syllabus units against official university curriculum notifications.
            </p>

            <h2 style={{ fontSize: '1.25rem', marginTop: '24px' }}>6. Limitation of Liability</h2>
            <p>
              In no event shall the LearnHub student project team, the {departmentName}, or {institutionName} be held liable for any direct, indirect, incidental, or consequential damages resulting from the use or inability to use the platform.
            </p>

            <h2 style={{ fontSize: '1.25rem', marginTop: '24px' }}>7. Changes to Terms</h2>
            <p>
              These terms may be updated to reflect curricular requirements or project milestones. The latest version will always be published on this page with a revised effective date. Continued use constitutes acceptance.
            </p>

            <h2 style={{ fontSize: '1.25rem', marginTop: '24px' }}>8. Contact Information</h2>
            <p>
              If you have questions regarding these terms or academic content removal requests, please contact the student team at:
              <br />
              <strong>contact@example.com</strong>
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
