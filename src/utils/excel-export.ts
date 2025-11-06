import * as XLSX from 'xlsx';

export const generateExcelReport = async (
  reportType: string,
  data: any
): Promise<Buffer> => {
  const workbook = XLSX.utils.book_new();

  if (data && typeof data === 'object') {
    // Convert data to worksheet format
    const convertToSheet = (obj: any): any[][] => {
      const rows: any[][] = [];

      if (Array.isArray(obj)) {
        // Array of objects
        if (obj.length > 0 && typeof obj[0] === 'object') {
          // Headers
          const headers = Object.keys(obj[0]);
          rows.push(headers);

          // Data rows
          obj.forEach((item) => {
            const row = headers.map((header) => item[header] || '');
            rows.push(row);
          });
        } else {
          // Simple array
          obj.forEach((item) => rows.push([item]));
        }
      } else if (typeof obj === 'object') {
        // Single object
        Object.entries(obj).forEach(([key, value]) => {
          if (Array.isArray(value)) {
            rows.push([key]);
            if (value.length > 0 && typeof value[0] === 'object') {
              const headers = Object.keys(value[0]);
              rows.push(headers);
              value.forEach((item: any) => {
                const row = headers.map((header) => item[header] || '');
                rows.push(row);
              });
            } else {
              value.forEach((item: any) => rows.push([item]));
            }
            rows.push([]); // Empty row separator
          } else {
            rows.push([key, value]);
          }
        });
      }

      return rows;
    };

    const worksheetData = convertToSheet(data);
    const worksheet = XLSX.utils.aoa_to_sheet(worksheetData);

    // Set column widths
    const maxWidth = 50;
    worksheet['!cols'] = worksheetData[0]?.map(() => ({ wch: maxWidth })) || [];

    XLSX.utils.book_append_sheet(workbook, worksheet, reportType);
  } else {
    // Empty worksheet
    const worksheet = XLSX.utils.aoa_to_sheet([['No data available']]);
    XLSX.utils.book_append_sheet(workbook, worksheet, reportType);
  }

  const excelBuffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
  return excelBuffer;
};

