//eligibilityController.js
const EligibilityRule = require('../models/EligibilityRule');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const upsertRule = asyncHandler(async (req, res) => {
  const { drive, minCgpa, maxBacklogs = 0, allowedBranches = [] } = req.body;
  const cleanedBranches = allowedBranches
    .filter((b) => typeof b === 'string' && b.trim())
    .map((b) => b.trim());

  const rule = await EligibilityRule.findOneAndUpdate(
    { drive },
    { drive, minCgpa, maxBacklogs, allowedBranches: cleanedBranches },
    { new: true, upsert: true, runValidators: true }
  );

  return res.status(200).json({
    success: true,
    message: 'Eligibility rule saved',
    data: rule,
  });
});

const getRuleByDrive = asyncHandler(async (req, res) => {
  const rule = await EligibilityRule.findOne({ drive: req.params.driveId }).populate(
    'drive',
    'title roleTitle status deadline'
  );

  if (!rule) {
    throw new ApiError(404, 'Eligibility rule not found');
  }

  return res.status(200).json({
    success: true,
    message: 'Eligibility rule fetched',
    data: rule,
  });
});

module.exports = {
  upsertRule,
  getRuleByDrive,
};
