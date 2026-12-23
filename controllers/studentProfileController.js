//studentProfileController.js
const crypto = require('node:crypto');
const fs = require('node:fs/promises');
const path = require('node:path');
const { getDatabase } = require('../config/db');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const resumeDirectory = path.join(__dirname, '..', 'uploads', 'resumes');
const profileSelect = `
  SELECT sp.id, sp.user_id AS userId, u.name, u.email, sp.branch, sp.cgpa,
         sp.graduation_year AS graduationYear, sp.backlogs,
         CASE WHEN sp.resume_path IS NOT NULL THEN 1 ELSE 0 END AS hasResume,
         sp.created_at AS createdAt
  FROM student_profiles sp
  INNER JOIN users u ON u.id = sp.user_id
`;

const getById = (id) =>
  getDatabase()
    .prepare(`${profileSelect} WHERE sp.id = ? AND sp.is_active = 1`)
    .get(id);

exports.createStudentProfile = asyncHandler(async (req, res) => {
  const db = getDatabase();
  const existing = db
    .prepare('SELECT id FROM student_profiles WHERE user_id = ?')
    .get(req.user.id);
  if (existing) {
    throw new ApiError(409, 'Student profile already exists');
  }

  const result = db
    .prepare(
      `INSERT INTO student_profiles
        (user_id, branch, cgpa, graduation_year, backlogs)
       VALUES (?, ?, ?, ?, ?)`
    )
    .run(
      req.user.id,
      req.body.branch.trim(),
      Number(req.body.cgpa),
      Number(req.body.graduationYear),
      Number(req.body.backlogs || 0)
    );
  const profile = getById(Number(result.lastInsertRowid));

  return res.status(201).json({
    success: true,
    message: 'Student profile created',
    data: { profile },
  });
});

exports.getStudentProfiles = asyncHandler(async (req, res) => {
  const db = getDatabase();
  const filters = ['sp.is_active = 1', 'u.is_active = 1'];
  const values = [];
  const { branch, minCgpa, maxCgpa, graduationYear } = req.query;

  if (branch) {
    filters.push('sp.branch LIKE ? COLLATE NOCASE');
    values.push(`%${branch.trim()}%`);
  }
  if (minCgpa !== undefined) {
    filters.push('sp.cgpa >= ?');
    values.push(Number(minCgpa));
  }
  if (maxCgpa !== undefined) {
    filters.push('sp.cgpa <= ?');
    values.push(Number(maxCgpa));
  }
  if (graduationYear !== undefined) {
    filters.push('sp.graduation_year = ?');
    values.push(Number(graduationYear));
  }

  const page = Number(req.query.page || 1);
  const limit = Number(req.query.limit || 10);
  const sortFields = {
    cgpa: 'sp.cgpa',
    graduationYear: 'sp.graduation_year',
    createdAt: 'sp.created_at',
  };
  const sortField = sortFields[req.query.sort] || sortFields.createdAt;
  const direction = req.query.order === 'asc' ? 'ASC' : 'DESC';
  const whereClause = filters.join(' AND ');

  const total = db
    .prepare(
      `SELECT COUNT(*) AS total
       FROM student_profiles sp
       INNER JOIN users u ON u.id = sp.user_id
       WHERE ${whereClause}`
    )
    .get(...values).total;
  const profiles = db
    .prepare(
      `${profileSelect}
       WHERE ${whereClause}
       ORDER BY ${sortField} ${direction}
       LIMIT ? OFFSET ?`
    )
    .all(...values, limit, (page - 1) * limit);

  return res.status(200).json({
    success: true,
    message: 'Student profiles retrieved',
    data: profiles,
    pagination: {
      total,
      page,
      limit,
      pages: Math.ceil(total / limit),
    },
  });
});

exports.getStudentProfile = asyncHandler(async (req, res) => {
  const profile = getById(Number(req.params.id));
  if (!profile) throw new ApiError(404, 'Student profile not found');

  return res.status(200).json({
    success: true,
    message: 'Student profile retrieved',
    data: { profile },
  });
});

exports.updateStudentProfile = asyncHandler(async (req, res) => {
  const result = getDatabase()
    .prepare(
      `UPDATE student_profiles
       SET branch = ?, cgpa = ?, graduation_year = ?, backlogs = ?
       WHERE id = ? AND is_active = 1`
    )
    .run(
      req.body.branch.trim(),
      Number(req.body.cgpa),
      Number(req.body.graduationYear),
      Number(req.body.backlogs || 0),
      Number(req.params.id)
    );
  if (result.changes === 0) throw new ApiError(404, 'Student profile not found');

  return res.status(200).json({
    success: true,
    message: 'Student profile updated',
    data: { profile: getById(Number(req.params.id)) },
  });
});

exports.uploadStudentResume = asyncHandler(async (req, res) => {
  if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
    throw new ApiError(400, 'A non-empty PDF file is required');
  }
  const startsWithPdfHeader = req.body.subarray(0, 5).toString('ascii') === '%PDF-';
  const hasPdfEndMarker = req.body.subarray(-1024).includes(Buffer.from('%%EOF'));
  if (!startsWithPdfHeader || !hasPdfEndMarker) {
    throw new ApiError(400, 'Uploaded file is not a valid PDF');
  }

  const profileId = Number(req.params.id);
  const filename = `${profileId}-${Date.now()}-${crypto.randomUUID()}.pdf`;
  const absolutePath = path.join(resumeDirectory, filename);
  const storedPath = path.relative(path.join(__dirname, '..'), absolutePath);
  const uploadedAt = new Date().toISOString();

  await fs.mkdir(resumeDirectory, { recursive: true });
  await fs.writeFile(absolutePath, req.body, { flag: 'wx' });

  let result;
  try {
    result = getDatabase()
      .prepare(
        `UPDATE student_profiles
         SET resume_path = ?, resume_uploaded_at = ?
         WHERE id = ? AND is_active = 1`
      )
      .run(storedPath, uploadedAt, profileId);
  } catch (error) {
    await fs.unlink(absolutePath).catch((cleanupError) => {
      console.error(`Failed to remove orphaned résumé: ${cleanupError.message}`);
    });
    throw error;
  }

  if (result.changes === 0) {
    await fs.unlink(absolutePath);
    throw new ApiError(404, 'Student profile not found');
  }

  return res.status(201).json({
    success: true,
    message: 'Résumé uploaded',
    data: {
      filename,
      size: req.body.length,
      uploadedAt,
    },
  });
});

exports.deleteStudentProfile = asyncHandler(async (req, res) => {
  const db = getDatabase();
  const profile = db
    .prepare('SELECT user_id FROM student_profiles WHERE id = ? AND is_active = 1')
    .get(Number(req.params.id));
  if (!profile) throw new ApiError(404, 'Student profile not found');

  db.exec('BEGIN IMMEDIATE');
  try {
    const result = db
      .prepare(
        'UPDATE student_profiles SET is_active = 0 WHERE id = ? AND is_active = 1'
      )
      .run(Number(req.params.id));
    if (result.changes === 0) {
      throw new ApiError(404, 'Student profile not found');
    }

    db.prepare('UPDATE users SET is_active = 0 WHERE id = ?').run(profile.user_id);
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }

  return res.status(204).end();
});
