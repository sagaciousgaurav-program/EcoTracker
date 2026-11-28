const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const challengeService = require('../services/challengeService');

exports.list = asyncHandler(async (req, res) => {
  sendSuccess(res, await challengeService.listActive(req.user._id, req.validatedQuery));
});

exports.history = asyncHandler(async (req, res) => {
  sendSuccess(res, await challengeService.history(req.user._id));
});

exports.getOne = asyncHandler(async (req, res) => {
  sendSuccess(res, await challengeService.getOne(req.user._id, req.params.id));
});

exports.join = asyncHandler(async (req, res) => {
  sendSuccess(res, await challengeService.join(req.user._id, req.params.id), 'Challenge joined', 201);
});

exports.claim = asyncHandler(async (req, res) => {
  const result = await challengeService.claim(req.user._id, req.params.id);
  sendSuccess(res, result, `+${result.reward.points} points claimed!`);
});
