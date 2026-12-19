const Item = require('../models/Item');
const Claim = require('../models/Claim');
const Match = require('../models/Match');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { createManyNotifications } = require('../services/notificationService');

// GET /api/admin/overview
const getAdminOverview = asyncHandler(async (_req, res) => {
  const [
    totalUsers,
    totalItems,
    openLost,
    openFound,
    resolvedItems,
    pendingClaims,
    approvedClaims,
    totalMatches,
    confirmedMatches,
  ] = await Promise.all([
    User.countDocuments(),
    Item.countDocuments(),
    Item.countDocuments({ type: 'lost', status: 'open' }),
    Item.countDocuments({ type: 'found', status: 'open' }),
    Item.countDocuments({ status: 'resolved' }),
    Claim.countDocuments({ status: 'pending' }),
    Claim.countDocuments({ status: 'approved' }),
    Match.countDocuments(),
    Match.countDocuments({ status: 'confirmed' }),
  ]);

  res.json({
    success: true,
    data: {
      totalUsers,
      totalItems,
      openLost,
      openFound,
      resolvedItems,
      pendingClaims,
      approvedClaims,
      totalMatches,
      confirmedMatches,
    },
  });
});

// GET /api/admin/claims
const listAllClaims = asyncHandler(async (req, res) => {
  const { status = 'all' } = req.query;
  const filter = status !== 'all' ? { status } : {};

  const claims = await Claim.find(filter)
    .populate({
      path: 'item',
      populate: { path: 'reporter', select: 'name email department' },
    })
    .populate({
      path: 'matchedItem',
      populate: { path: 'reporter', select: 'name email department' },
    })
    .populate('claimant', 'name email department phone')
    .populate('reviewedBy', 'name')
    .sort({ status: 1, createdAt: -1 });

  res.json({
    success: true,
    data: { claims },
  });
});

// PATCH /api/admin/claims/:id/review
const reviewClaim = asyncHandler(async (req, res) => {
  const { status, adminNote = '' } = req.body;
  if (!['approved', 'rejected'].includes(status)) {
    throw new ApiError(400, 'Review status must be either "approved" or "rejected".');
  }

  const claim = await Claim.findById(req.params.id).populate('item');
  if (!claim) {
    throw new ApiError(404, 'Claim not found.');
  }

  if (claim.status !== 'pending') {
    throw new ApiError(400, `This claim has already been ${claim.status}.`);
  }

  claim.status = status;
  claim.adminNote = adminNote;
  claim.reviewedBy = req.user._id;
  claim.reviewedAt = new Date();
  await claim.save();

  const notifications = [];

  if (status === 'approved') {
    // Mark item as resolved
    if (claim.item) {
      claim.item.status = 'resolved';
      await claim.item.save();

      notifications.push({
        user: claim.item.reporter,
        type: 'claim_approved',
        title: 'Claim approved — item resolved',
        message: `An admin approved an ownership claim for "${claim.item.title}". Coordinate handover via LostLink admin desk.${adminNote ? ` Note: ${adminNote}` : ''}`,
        relatedItem: claim.item._id,
        relatedClaim: claim._id,
      });
    }

    // Notify approved claimant
    notifications.push({
      user: claim.claimant,
      type: 'claim_approved',
      title: 'Your claim was approved!',
      message: `Your claim for "${claim.item?.title || 'item'}" has been approved.${adminNote ? ` Pickup note: ${adminNote}` : ' Please contact the LostLink desk to collect your item.'}`,
      relatedItem: claim.item?._id || null,
      relatedClaim: claim._id,
    });

    // If linked to a matched opposite report, confirm the match & resolve both items
    if (claim.matchedItem) {
      const matchedItemDoc = await Item.findById(claim.matchedItem);
      if (matchedItemDoc) {
        matchedItemDoc.status = 'resolved';
        await matchedItemDoc.save();
      }
      await Match.findOneAndUpdate(
        {
          $or: [
            { lostItem: claim.item._id, foundItem: claim.matchedItem },
            { lostItem: claim.matchedItem, foundItem: claim.item._id },
          ],
        },
        { status: 'confirmed' }
      );
    }

    // Auto-reject all other pending claims on the same item
    const competingClaims = await Claim.find({
      item: claim.item._id,
      _id: { $ne: claim._id },
      status: 'pending',
    });

    for (const other of competingClaims) {
      other.status = 'rejected';
      other.adminNote = 'Another ownership claim for this item was verified and approved.';
      other.reviewedBy = req.user._id;
      other.reviewedAt = new Date();
      await other.save();

      notifications.push({
        user: other.claimant,
        type: 'claim_rejected',
        title: 'Claim closed',
        message: `Your claim for "${claim.item?.title || 'item'}" was closed because another claim was verified and approved.`,
        relatedItem: claim.item?._id || null,
        relatedClaim: other._id,
      });
    }
  } else {
    notifications.push({
      user: claim.claimant,
      type: 'claim_rejected',
      title: 'Claim not approved',
      message: `Your claim for "${claim.item?.title || 'item'}" was rejected.${adminNote ? ` Reason: ${adminNote}` : ''}`,
      relatedItem: claim.item?._id || null,
      relatedClaim: claim._id,
    });
  }

  await createManyNotifications(notifications);

  const populated = await Claim.findById(claim._id)
    .populate({
      path: 'item',
      populate: { path: 'reporter', select: 'name email department' },
    })
    .populate('claimant', 'name email department phone')
    .populate('reviewedBy', 'name');

  res.json({
    success: true,
    message: `Claim ${status} successfully.`,
    data: { claim: populated },
  });
});

// PATCH /api/admin/items/:id/status
const updateItemStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  if (!['open', 'claimed', 'resolved', 'archived'].includes(status)) {
    throw new ApiError(400, 'Invalid item status.');
  }

  const item = await Item.findByIdAndUpdate(
    req.params.id,
    { status },
    { new: true, runValidators: true }
  ).populate('reporter', 'name email department');

  if (!item) {
    throw new ApiError(404, 'Item not found.');
  }

  res.json({
    success: true,
    message: `Item status updated to "${status}".`,
    data: { item },
  });
});

module.exports = {
  getAdminOverview,
  listAllClaims,
  reviewClaim,
  updateItemStatus,
};
