//shortlistCsvStream.js
const { Readable, Transform } = require('node:stream');

const escapeCsv = (value) => {
  const str = value === null || value === undefined ? '' : String(value);
  return /[",\n\r]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
};

const createShortlistCsvStream = (rows) => {
  const source = Readable.from(rows, { objectMode: true });
  let headerSent = false;

  const toCsv = new Transform({
    writableObjectMode: true,
    transform(row, _encoding, callback) {
      try {
        if (!headerSent) {
          this.push('applicationId,driveId,studentId,status,appliedAt\n');
          headerSent = true;
        }
        const line =
          [
            escapeCsv(row._id),
            escapeCsv(row.drive),
            escapeCsv(row.student),
            escapeCsv(row.status || 'shortlisted'),
            escapeCsv(row.appliedAt ? new Date(row.appliedAt).toISOString() : ''),
          ].join(',') + '\n';
        callback(null, line);
      } catch (error) {
        callback(error);
      }
    },
  });

  source.on('error', (error) => toCsv.destroy(error));
  source.pipe(toCsv);
  return toCsv;
};

module.exports = { createShortlistCsvStream };
