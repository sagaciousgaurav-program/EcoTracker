const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const activityService = require('../services/activityService');

exports.create = asyncHandler(async (req, res) => {
  const result = await activityService.create(req.user._id, req.validatedBody);
  sendSuccess(res, result, 'Activity logged', 201);
});

exports.list = asyncHandler(async (req, res) => {
  const { items, meta } = await activityService.list(req.user._id, req.validatedQuery);
  sendSuccess(res, items, 'OK', 200, meta);
});

exports.getOne = asyncHandler(async (req, res) => {
  const activity = await activityService.getOwned(req.user._id, req.params.id);
  sendSuccess(res, activity);
});

exports.update = asyncHandler(async (req, res) => {
  const result = await activityService.update(req.user._id, req.params.id, req.validatedBody);
  sendSuccess(res, result, 'Activity updated');
});

exports.remove = asyncHandler(async (req, res) => {
  const result = await activityService.remove(req.user._id, req.params.id);
  sendSuccess(res, result, 'Activity deleted');
});
