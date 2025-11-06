import jsPDF from 'jspdf';

export const generatePDFReport = async (
  reportType: string,
  data: any
): Promise<Buffer> => {
  const doc = new jsPDF();

  doc.setFontSize(18);
  doc.text('Sweets Management System', 105, 20, { align: 'center' });
  doc.setFontSize(14);
  doc.text(`Report: ${reportType}`, 105, 30, { align: 'center' });
  doc.text(`Generated: ${new Date().toLocaleDateString()}`, 105, 40, { align: 'center' });

  // Add report data
  let yPos = 60;
  doc.setFontSize(12);

  if (data && typeof data === 'object') {
    const formatData = (obj: any, depth: number = 0): void => {
      for (const [key, value] of Object.entries(obj)) {
        if (yPos > 280) {
          doc.addPage();
          yPos = 20;
        }

        if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
          doc.setFont('helvetica', 'bold');
          doc.text(`${key}:`, 20, yPos);
          yPos += 7;
          formatData(value, depth + 1);
        } else if (Array.isArray(value)) {
          doc.setFont('helvetica', 'bold');
          doc.text(`${key}:`, 20, yPos);
          yPos += 7;
          value.forEach((item, index) => {
            if (typeof item === 'object') {
              formatData(item, depth + 1);
            } else {
              doc.setFont('helvetica', 'normal');
              doc.text(`  ${index + 1}. ${item}`, 25, yPos);
              yPos += 7;
            }
          });
        } else {
          doc.setFont('helvetica', 'normal');
          doc.text(`${key}: ${value}`, 25, yPos);
          yPos += 7;
        }
      }
    };

    formatData(data);
  } else {
    doc.text('No data available', 20, yPos);
  }

  const pdfOutput = doc.output('arraybuffer');
  return Buffer.from(pdfOutput);
};

