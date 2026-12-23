//interviewRoundController.js
const InterviewRound = require('../models/InterviewRound');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const listRounds = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.application) {
    filter.application = String(req.query.application).trim();
  }

  const rounds = await InterviewRound.find(filter)
    .populate('application', 'drive student status')
    .sort({ roundNumber: 1, createdAt: 1 });

  return res.status(200).json({
    success: true,
    message: 'Interview rounds fetched',
    data: rounds,
  });
});

const scheduleRound = asyncHandler(async (req, res) => {
  const { application, roundNumber, roundName, scheduledAt, status, feedback } = req.body;

  try {
    const round = await InterviewRound.create({
      application,
      roundNumber,
      roundName: roundName.trim(),
      scheduledAt: scheduledAt ? new Date(scheduledAt) : null,
      status: status || 'scheduled',
      feedback: feedback ? feedback.trim() : undefined,
    });

    return res.status(201).json({
      success: true,
      message: 'Interview round scheduled',
      data: round,
    });
  } catch (error) {
    if (error && error.code === 11000) {
      throw new ApiError(409, 'This round number already exists for the application');
    }
    throw error;
  }
});

const updateRoundStatus = asyncHandler(async (req, res) => {
  const updates = { status: req.body.status };
  if (req.body.feedback !== undefined) {
    updates.feedback = req.body.feedback.trim();
  }

  const round = await InterviewRound.findByIdAndUpdate(req.params.id, updates, {
    new: true,
    runValidators: true,
  });

  if (!round) {
    throw new ApiError(404, 'Interview round not found');
  }

  return res.status(200).json({
    success: true,
    message: 'Interview round updated',
    data: round,
  });
});

module.exports = {
  listRounds,
  scheduleRound,
  updateRoundStatus,
};
