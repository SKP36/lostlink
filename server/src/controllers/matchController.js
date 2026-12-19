const Match = require('../models/Match');
const Item = require('../models/Item');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { generateMatchesForItem, populateMatchQuery } = require('../services/matchService');

// GET /api/matches
const listMatches = asyncHandler(async (req, res) => {
  const { status = 'all', minScore = 0, scope = 'all' } = req.query;

  const filter = {};
  if (status && status !== 'all') {
    filter.status = status;
  }
  const min = Math.max(0, Math.min(100, Number(minScore) || 0));
  if (min > 0) {
    filter.score = { $gte: min };
  }

  if (scope === 'mine' && req.user) {
    const myItems = await Item.find({ reporter: req.user._id }).select('_id');
    const myIds = myItems.map((i) => i._id);
    filter.$or = [{ lostItem: { $in: myIds } }, { foundItem: { $in: myIds } }];
  }

  const matches = await populateMatchQuery(Match.find(filter).sort({ score: -1, createdAt: -1 }))
    .limit(100);

  res.json({
    success: true,
    data: { matches },
  });
});

// GET /api/matches/item/:itemId
const getMatchesForItem = asyncHandler(async (req, res) => {
  const item = await Item.findById(req.params.itemId);
  if (!item) {
    throw new ApiError(404, 'Item not found.');
  }

  const matches = await populateMatchQuery(
    Match.find({
      $or: [{ lostItem: item._id }, { foundItem: item._id }],
      status: { $ne: 'dismissed' },
    }).sort({ score: -1 })
  );

  res.json({
    success: true,
    data: { matches },
  });
});

// POST /api/matches/recompute/:itemId
const recomputeMatchesForItem = asyncHandler(async (req, res) => {
  const item = await Item.findById(req.params.itemId);
  if (!item) {
    throw new ApiError(404, 'Item not found.');
  }

  const isOwner = String(item.reporter) === String(req.user._id);
  const isAdmin = req.user.role === 'admin';
  if (!isOwner && !isAdmin) {
    throw new ApiError(403, 'Only the item reporter or an admin can recompute matches.');
  }

  const saved = await generateMatchesForItem(item, { notify: true });
  const matches = saved.length
    ? await populateMatchQuery(
        Match.find({ _id: { $in: saved.map((m) => m._id) } }).sort({ score: -1 })
      )
    : [];

  res.json({
    success: true,
    message: `Smart Match scan completed. Found ${matches.length} suggestion${matches.length === 1 ? '' : 's'}.`,
    data: { matches },
  });
});

// PATCH /api/matches/:id/status
const updateMatchStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  if (!['suggested', 'dismissed', 'confirmed'].includes(status)) {
    throw new ApiError(400, 'Status must be suggested, dismissed, or confirmed.');
  }

  const match = await Match.findById(req.params.id).populate('lostItem foundItem');
  if (!match) {
    throw new ApiError(404, 'Match not found.');
  }

  const isInvolved =
    String(match.lostItem?.reporter) === String(req.user._id) ||
    String(match.foundItem?.reporter) === String(req.user._id);
  const isAdmin = req.user.role === 'admin';

  if (!isInvolved && !isAdmin) {
    throw new ApiError(403, 'Only involved reporters or an admin can update this match.');
  }

  if (status === 'confirmed' && !isAdmin) {
    throw new ApiError(403, 'Only administrators can officially confirm a match.');
  }

  match.status = status;
  await match.save();

  const updated = await populateMatchQuery(Match.findById(match._id));

  res.json({
    success: true,
    message: `Match marked as ${status}.`,
    data: { match: updated },
  });
});

module.exports = {
  listMatches,
  getMatchesForItem,
  recomputeMatchesForItem,
  updateMatchStatus,
};
