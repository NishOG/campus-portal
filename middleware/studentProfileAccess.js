const { getDatabase } = require('../config/db');

const requireStudentSelfOrOfficer = (req, res, next) => {
  const profileId = Number(req.params.id);
  if (!Number.isInteger(profileId) || profileId < 1) {
    return res.status(400).json({
      message: 'Student profile id must be a positive integer',
    });
  }

  const profile = getDatabase()
    .prepare(
      `SELECT user_id
       FROM student_profiles
       WHERE id = ? AND is_active = 1`
    )
    .get(profileId);

  if (!profile) {
    return res.status(404).json({ message: 'Student profile not found' });
  }

  const isOfficer = req.user.role === 'placement_officer';
  const isOwner = req.user.role === 'student' && profile.user_id === req.user.id;

  if (!isOfficer && !isOwner) {
    return res.status(403).json({
      message: 'You do not have permission to access this profile',
    });
  }

  return next();
};

module.exports = { requireStudentSelfOrOfficer };