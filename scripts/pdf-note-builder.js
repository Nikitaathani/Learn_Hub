const fs = require('fs');
const path = require('path');
const PDFDocument = require('pdfkit');

const FOOTER_TEXT = 'Student-prepared study notes. Not an official university publication.';

/**
 * Render an original study-note or guide PDF document using PDFKit.
 */
function createStudyNotePdf(notesRoot, unit) {
  return new Promise((resolve, reject) => {
    const dir = path.join(notesRoot, unit.subjectCode);
    fs.mkdirSync(dir, { recursive: true });
    const outPath = path.join(dir, unit.filename);

    const doc = new PDFDocument({
      size: 'A4',
      margins: { top: 56, bottom: 64, left: 54, right: 54 },
      bufferPages: true
    });

    const stream = fs.createWriteStream(outPath);
    doc.pipe(stream);

    doc.font('Helvetica-Bold').fontSize(11).fillColor('#616F84')
      .text(`${unit.subjectCode} - ${unit.subjectName} | Semester ${unit.semester}`, { align: 'left' });
    doc.moveDown(0.3);
    doc.font('Helvetica-Bold').fontSize(20).fillColor('#2B2623')
      .text(unit.title);
    doc.font('Helvetica').fontSize(11).fillColor('#685C54')
      .text(unit.unit);
    doc.moveDown(0.4);
    doc.font('Helvetica-Oblique').fontSize(9.5).fillColor('#685C54')
      .text(unit.syllabusNote);

    doc.moveDown(0.6);
    doc.moveTo(54, doc.y).lineTo(541, doc.y).strokeColor('#DCD1C7').lineWidth(1).stroke();
    doc.moveDown(0.8);

    doc.font('Helvetica-Bold').fontSize(13).fillColor('#2B2623')
      .text(unit.conceptsHeading || 'Key Definitions and Concepts');
    doc.moveDown(0.4);

    for (const c of unit.concepts) {
      doc.font('Helvetica-Bold').fontSize(11).fillColor('#2B2623').text(c.heading);
      doc.moveDown(0.15);
      doc.font('Helvetica').fontSize(10.5).fillColor('#2B2623').text(c.body, { lineGap: 3 });
      if (c.code) {
        doc.moveDown(0.2);
        doc.font('Courier').fontSize(9).fillColor('#2B2623')
          .text(c.code, { indent: 12, lineGap: 1.5 });
      }
      doc.moveDown(0.5);
    }

    doc.moveDown(0.3);
    doc.font('Helvetica-Bold').fontSize(13).fillColor('#2B2623')
      .text(unit.examplesHeading || 'Worked Examples');
    doc.moveDown(0.4);

    for (const ex of unit.examples) {
      doc.font('Helvetica-Bold').fontSize(10.5).fillColor('#2B2623').text(ex.problem);
      doc.moveDown(0.2);
      for (const step of ex.steps) {
        doc.font('Helvetica').fontSize(10).fillColor('#2B2623').text(step, { indent: 12, lineGap: 2 });
      }
      if (ex.code) {
        doc.moveDown(0.2);
        doc.font('Courier').fontSize(9).fillColor('#2B2623')
          .text(ex.code, { indent: 16, lineGap: 1.5 });
      }
      doc.moveDown(0.5);
    }

    doc.moveDown(0.3);
    doc.font('Helvetica-Bold').fontSize(13).fillColor('#2B2623')
      .text('Revision Summary');
    doc.moveDown(0.4);

    for (const bullet of unit.summary) {
      doc.font('Helvetica').fontSize(10.5).fillColor('#2B2623').text(`* ${bullet}`, { indent: 10, lineGap: 2 });
    }

    doc.moveDown(0.6);
    doc.font('Helvetica-Bold').fontSize(13).fillColor('#2B2623')
      .text('Practice Questions');
    doc.moveDown(0.4);

    for (const q of unit.questions) {
      doc.font('Helvetica').fontSize(10.5).fillColor('#2B2623').text(q, { lineGap: 3 });
      doc.moveDown(0.2);
    }

    const pages = doc.bufferedPageRange();
    for (let i = 0; i < pages.count; i++) {
      doc.switchToPage(i);
      const bottomY = doc.page.height - 40;
      doc.moveTo(54, bottomY - 8).lineTo(541, bottomY - 8).strokeColor('#DCD1C7').lineWidth(0.5).stroke();
      doc.font('Helvetica').fontSize(8.5).fillColor('#685C54')
        .text(FOOTER_TEXT, 54, bottomY, { width: 380, align: 'left', lineBreak: false });
      doc.text(`Page ${i + 1} of ${pages.count}`, 440, bottomY, { width: 100, align: 'right', lineBreak: false });
    }

    doc.end();
    stream.on('finish', () => resolve(outPath));
    stream.on('error', reject);
  });
}

async function generateSemesterPdfs(semesterNumber, units) {
  const notesRoot = path.resolve(__dirname, `../notes/sem${semesterNumber}`);
  console.log(`Generating ${units.length} Semester ${semesterNumber} PDF study notes into ${notesRoot}...`);
  for (const unit of units) {
    const out = await createStudyNotePdf(notesRoot, { ...unit, semester: semesterNumber });
    console.log(`  Created ${path.relative(process.cwd(), out)}`);
  }
  console.log(`Done generating Semester ${semesterNumber} study notes.`);
}

module.exports = {
  FOOTER_TEXT,
  createStudyNotePdf,
  generateSemesterPdfs
};
