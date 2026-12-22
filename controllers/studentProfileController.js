const crypto = require('crypto');
const fs = require('fs/promises');
const path = require('path');
const { getDatabase } = require('../config/db');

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

exports.createStudentProfile = async (req, res) => {
  try {
    const db = getDatabase();
    const { branch, cgpa, graduationYear, backlogs } = req.body;

    if (!branch || cgpa === undefined || !graduationYear) {
      return res.status(400).json({
        message: 'Branch, cgpa, and graduationYear are required',
      });
    }

    const existing = db
      .prepare('SELECT id FROM student_profiles WHERE user_id = ?')
      .get(req.user.id);
    if (existing) {
      return res.status(409).json({ message: 'Student profile already exists' });
    }

    const result = db
      .prepare(
        `INSERT INTO student_profiles
          (user_id, branch, cgpa, graduation_year, backlogs)
         VALUES (?, ?, ?, ?, ?)`
      )
      .run(
        req.user.id,
        branch.trim(),
        Number(cgpa),
        Number(graduationYear),
        Number(backlogs || 0)
      );

    const profile = getById(Number(result.lastInsertRowid));
    return res.status(201).json({
      success: true,
      message: 'Student profile created',
      data: { profile },
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

exports.getStudentProfiles = async (req, res) => {
  try {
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

    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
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
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

exports.getStudentProfile = async (req, res) => {
  try {
    const profile = getById(Number(req.params.id));
    if (!profile) {
      return res.status(404).json({ message: 'Student profile not found' });
    }

    return res.status(200).json({
      success: true,
      message: 'Student profile retrieved',
      data: { profile },
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

exports.updateStudentProfile = async (req, res) => {
  try {
    const { branch, cgpa, graduationYear, backlogs } = req.body;
    const result = getDatabase()
      .prepare(
        `UPDATE student_profiles
         SET branch = ?, cgpa = ?, graduation_year = ?, backlogs = ?
         WHERE id = ? AND is_active = 1`
      )
      .run(
        branch.trim(),
        Number(cgpa),
        Number(graduationYear),
        Number(backlogs || 0),
        Number(req.params.id)
      );

    if (result.changes === 0) {
      return res.status(404).json({ message: 'Student profile not found' });
    }

    return res.status(200).json({
      success: true,
      message: 'Student profile updated',
      data: { profile: getById(Number(req.params.id)) },
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

exports.uploadStudentResume = async (req, res) => {
  try {
    if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
      return res.status(400).json({ message: 'A non-empty PDF file is required' });
    }

    const startsWithPdfHeader = req.body.subarray(0, 5).toString('ascii') === '%PDF-';
    const hasPdfEndMarker = req.body.subarray(-1024).includes(Buffer.from('%%EOF'));
    if (!startsWithPdfHeader || !hasPdfEndMarker) {
      return res.status(400).json({ message: 'Uploaded file is not a valid PDF' });
    }

    const profileId = Number(req.params.id);
    const filename = `${profileId}-${Date.now()}-${crypto.randomUUID()}.pdf`;
    const absolutePath = path.join(resumeDirectory, filename);
    const storedPath = path.relative(path.join(__dirname, '..'), absolutePath);
    const uploadedAt = new Date().toISOString();

    await fs.mkdir(resumeDirectory, { recursive: true });
    await fs.writeFile(absolutePath, req.body, { flag: 'wx' });

    const result = getDatabase()
      .prepare(
        `UPDATE student_profiles
         SET resume_path = ?, resume_uploaded_at = ?
         WHERE id = ? AND is_active = 1`
      )
      .run(storedPath, uploadedAt, profileId);

    if (result.changes === 0) {
      await fs.unlink(absolutePath).catch(() => {});
      return res.status(404).json({ message: 'Student profile not found' });
    }

    return res.status(201).json({
      success: true,
      message: 'Resume uploaded',
      data: {
        filename,
        size: req.body.length,
        uploadedAt,
      },
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

exports.deleteStudentProfile = async (req, res) => {
  const db = getDatabase();
  const profileId = Number(req.params.id);

  try {
    const profile = db
      .prepare('SELECT user_id FROM student_profiles WHERE id = ? AND is_active = 1')
      .get(profileId);
    if (!profile) {
      return res.status(404).json({ message: 'Student profile not found' });
    }

    db.exec('BEGIN IMMEDIATE');
    try {
      const result = db
        .prepare(
          'UPDATE student_profiles SET is_active = 0 WHERE id = ? AND is_active = 1'
        )
        .run(profileId);

      if (result.changes === 0) {
        db.exec('ROLLBACK');
        return res.status(404).json({ message: 'Student profile not found' });
      }

      db.prepare('UPDATE users SET is_active = 0 WHERE id = ?').run(profile.user_id);
      db.exec('COMMIT');
    } catch (txError) {
      db.exec('ROLLBACK');
      throw txError;
    }

    return res.status(204).end();
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};