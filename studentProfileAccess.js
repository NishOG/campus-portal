const { getDatabase } = require('../config/db');
const ApiError = require('../utils/ApiError');

const requireStudentSelfOrOfficer = (req, res, next) => {
  const profileId = Number(req.params.id);
  if (!Number.isSafeInteger(profileId) || profileId < 1) {
    return next(new ApiError(400, 'Student profile id must be a positive integer'));
  }

  const profile = getDatabase()
    .prepare(
      `SELECT user_id
       FROM student_profiles
       WHERE id = ? AND is_active = 1`
    )
    .get(profileId);

  if (!profile) {
    return next(new ApiError(404, 'Student profile not found'));
  }
  if (
    req.user.role !== 'placement_officer' &&
    (req.user.role !== 'student' || profile.user_id !== req.user.id)
  ) {
    return next(new ApiError(403, 'You do not have permission to access this profile'));
  }

  return next();
};

module.exports = { requireStudentSelfOrOfficer };
