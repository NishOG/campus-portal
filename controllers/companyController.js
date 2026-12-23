//companyController.js
const Company = require('../models/Company');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const listCompanies = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.industry) {
    filter.industry = String(req.query.industry).trim();
  }

  const companies = await Company.find(filter)
    .populate('recruiter', 'name email role')
    .populate('createdBy', 'name email role')
    .sort({ createdAt: -1 });

  return res.status(200).json({
    success: true,
    message: 'Companies fetched',
    data: companies,
  });
});

const getCompanyById = asyncHandler(async (req, res) => {
  const company = await Company.findById(req.params.id)
    .populate('recruiter', 'name email role')
    .populate('createdBy', 'name email role');

  if (!company) {
    throw new ApiError(404, 'Company not found');
  }

  return res.status(200).json({
    success: true,
    message: 'Company fetched',
    data: company,
  });
});

const createCompany = asyncHandler(async (req, res) => {
  const { name, industry, website, recruiter } = req.body;
  const userId = req.user ? req.user._id || req.user.id : undefined;

  try {
    const company = await Company.create({
      name: name.trim(),
      industry: industry.trim(),
      website: website ? website.trim() : undefined,
      recruiter: recruiter || userId,
      createdBy: userId,
    });

    return res.status(201).json({
      success: true,
      message: 'Company created',
      data: company,
    });
  } catch (error) {
    if (error && error.code === 11000) {
      throw new ApiError(409, 'A company with this name already exists');
    }
    throw error;
  }
});

const updateCompany = asyncHandler(async (req, res) => {
  const updates = { ...req.body };
  if (typeof updates.name === 'string') updates.name = updates.name.trim();
  if (typeof updates.industry === 'string') updates.industry = updates.industry.trim();
  if (typeof updates.website === 'string') updates.website = updates.website.trim();

  try {
    const company = await Company.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });

    if (!company) {
      throw new ApiError(404, 'Company not found');
    }

    return res.status(200).json({
      success: true,
      message: 'Company updated',
      data: company,
    });
  } catch (error) {
    if (error && error.code === 11000) {
      throw new ApiError(409, 'A company with this name already exists');
    }
    throw error;
  }
});

const deleteCompany = asyncHandler(async (req, res) => {
  const company = await Company.findByIdAndDelete(req.params.id);
  if (!company) {
    throw new ApiError(404, 'Company not found');
  }

  return res.status(200).json({
    success: true,
    message: 'Company deleted',
    data: { id: company._id },
  });
});

module.exports = {
  listCompanies,
  getCompanyById,
  createCompany,
  updateCompany,
  deleteCompany,
};
