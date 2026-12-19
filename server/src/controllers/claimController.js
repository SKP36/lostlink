const Claim = require('../models/Claim');
const Item = require('../models/Item');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { createNotification, createManyNotifications } = require('../services/notificationService');

// POST /api/claims
const createClaim = asyncHandler(async (req, res) => {
  const { itemId, matchedItemId, ownershipProof, contactInfo } = req.body;

  const item = await Item.findById(itemId);
  if (!item) {
    throw new ApiError(404, 'The requested item report does not exist.');
  }

  if (item.status !== 'open') {
    throw new ApiError(400, 'This item is no longer open for new claims.');
  }

  if (String(item.reporter) === String(req.user._id)) {
    throw new ApiError(400, 'You cannot submit a claim on your own report.');
  }

  const existingPending = await Claim.findOne({
    item: item._id,
    claimant: req.user._id,
    status: 'pending',
  });
  if (existingPending) {
    throw new ApiError(409, 'You already have a pending claim for this item.');
  }

  let validMatchedItem = null;
  if (matchedItemId) {
    validMatchedItem = await Item.findById(matchedItemId);
  }

  const claim = await Claim.create({
    item: item._id,
    matchedItem: validMatchedItem ? validMatchedItem._id : null,
    claimant: req.user._id,
    ownershipProof,
    contactInfo,
    status: 'pending',
  });

  // Notify item reporter and all administrators
  const admins = await User.find({ role: 'admin' }).select('_id');
  const notifications = [
    {
      user: item.reporter,
      type: 'claim_submitted',
      title: 'New ownership claim received',
      message: `${req.user.name} submitted a claim for "${item.title}". An admin will review it shortly.`,
      relatedItem: item._id,
      relatedClaim: claim._id,
    },
    ...admins
      .filter((admin) => String(admin._id) !== String(item.reporter))
      .map((admin) => ({
        user: admin._id,
        type: 'claim_submitted',
        title: 'Claim awaiting admin review',
        message: `${req.user.name} claimed "${item.title}" (${item.type}). Review in Admin Panel.`,
        relatedItem: item._id,
        relatedClaim: claim._id,
      })),
  ];

  await createManyNotifications(notifications);

  const populated = await Claim.findById(claim._id)
    .populate('item', 'title type category location imageUrl status')
    .populate('matchedItem', 'title type category location imageUrl status')
    .populate('claimant', 'name email department');

  res.status(201).json({
    success: true,
    message: 'Claim submitted successfully and sent for admin approval.',
    data: { claim: populated },
  });
});

// GET /api/claims/mine
const getMyClaims = asyncHandler(async (req, res) => {
  const claims = await Claim.find({ claimant: req.user._id })
    .populate('item', 'title type category location imageUrl status dateOccurred')
    .populate('matchedItem', 'title type category location imageUrl status')
    .populate('reviewedBy', 'name')
    .sort({ createdAt: -1 });

  res.json({
    success: true,
    data: { claims },
  });
});

// GET /api/claims/:id
const getClaimById = asyncHandler(async (req, res) => {
  const claim = await Claim.findById(req.params.id)
    .populate('item')
    .populate('matchedItem')
    .populate('claimant', 'name email department phone')
    .populate('reviewedBy', 'name');

  if (!claim) {
    throw new ApiError(404, 'Claim not found.');
  }

  const isClaimant = String(claim.claimant._id) === String(req.user._id);
  const isReporter = String(claim.item?.reporter) === String(req.user._id);
  const isAdmin = req.user.role === 'admin';

  if (!isClaimant && !isReporter && !isAdmin) {
    throw new ApiError(403, 'You do not have permission to view this claim.');
  }

  res.json({
    success: true,
    data: { claim },
  });
});

// DELETE /api/claims/:id (withdraw pending claim)
const withdrawClaim = asyncHandler(async (req, res) => {
  const claim = await Claim.findById(req.params.id);
  if (!claim) {
    throw new ApiError(404, 'Claim not found.');
  }

  const isOwner = String(claim.claimant) === String(req.user._id);
  const isAdmin = req.user.role === 'admin';
  if (!isOwner && !isAdmin) {
    throw new ApiError(403, 'You can only withdraw your own claim.');
  }

  if (claim.status !== 'pending' && !isAdmin) {
    throw new ApiError(400, 'Only pending claims can be withdrawn.');
  }

  await Claim.deleteOne({ _id: claim._id });
  await createNotification({
    user: claim.claimant,
    type: 'system',
    title: 'Claim withdrawn',
    message: 'Your ownership claim has been withdrawn.',
    relatedItem: claim.item,
  });

  res.json({
    success: true,
    message: 'Claim withdrawn successfully.',
  });
});

module.exports = { createClaim, getMyClaims, getClaimById, withdrawClaim };
