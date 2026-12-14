const fs = require('fs');
const path = require('path');
const { pipeline } = require('stream');

// Anchor the path to this file so the endpoint works regardless of the
// directory the server was started from.
const LOG_PATH = path.join(__dirname, '..', 'logs', 'error.log');

// Stream the error log file. Missing file -> 404 JSON.
// Any other failure -> 500 JSON if headers not yet sent, otherwise
// destroy the response so the client sees an aborted transfer.
exports.downloadErrorLog = (req, res) => {
  const stream = fs.createReadStream(LOG_PATH);

  // Set the response headers only once the file has actually opened.
  // If open never fires (ENOENT), res.json() will set its own Content-Type.
  stream.on('open', () => {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="error.log"');
  });

  pipeline(stream, res, (error) => {
    if (!error) return;

    if (!res.headersSent) {
      if (error.code === 'ENOENT') {
        return res.status(404).json({
          success: false,
          message: 'Log file not found',
          data: {},
        });
      }
      return res.status(500).json({
        success: false,
        message: 'Failed to stream log file',
        data: {},
      });
    }

    // Headers already sent — cannot emit JSON. Signal failure to the client.
    res.destroy(error);
  });
};