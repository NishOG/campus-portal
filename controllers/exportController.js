const { Readable, Transform, pipeline } = require('stream');
const Tenant = require('../models/Tenant');
const asyncHandler = require('../utils/asyncHandler');

const CSV_HEADER = 'name,email,phone,room,rentAmount,status,joinDate\n';

// Wrap a value in quotes and double embedded quotes per RFC 4180.
const escapeCsv = (value) => {
  const text = value === null || value === undefined ? '' : String(value);
  return `"${text.replace(/"/g, '""')}"`;
};

// Stream all non-deleted tenants as a CSV download.
// Pipeline: Readable.from(docs) -> Transform (objectMode -> CSV rows) -> res.
exports.exportTenantsCsv = asyncHandler(async (req, res) => {
  const docs = await Tenant.find({ isDeleted: false })
    .select('-idProof')
    .populate('room', 'roomNumber floor')
    .lean();

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="tenants.csv"');

  if (docs.length === 0) {
    res.end(CSV_HEADER);
    return;
  }

  let headerWritten = false;

  const source = Readable.from(docs);

  const toCsv = new Transform({
    writableObjectMode: true,
    transform(record, _encoding, callback) {
      let chunk = '';

      if (!headerWritten) {
        chunk += CSV_HEADER;
        headerWritten = true;
      }

      chunk +=
        [
          escapeCsv(record.name),
          escapeCsv(record.email),
          escapeCsv(record.phone),
          escapeCsv(record.room ? record.room.roomNumber : ''),
          escapeCsv(record.rentAmount),
          escapeCsv(record.status),
          escapeCsv(record.joinDate),
        ].join(',') + '\n';

      callback(null, chunk);
    },
  });

  pipeline(source, toCsv, res, (error) => {
    if (!error) return;

    if (!res.headersSent) {
      res.status(500).json({
        success: false,
        message: 'CSV export failed',
        data: {},
      });
    } else {
      // Headers already sent — cannot emit JSON; signal failure to client.
      res.destroy(error);
    }
  });
});