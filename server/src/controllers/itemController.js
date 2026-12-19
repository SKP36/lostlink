const fs = require('fs');
const path = require('path');
const Item = require('../models/Item');
const Match = require('../models/Match');
const Claim = require('../models/Claim');
const Notification = require('../models/Notification');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const env = require('../config/env');
const { generateMatchesForItem, populateMatchQuery } = require('../services/matchService');

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function removeUploadedFile(imageUrl) {
  if (!imageUrl || !imageUrl.startsWith('/uploads/')) return;
  const filename = path.basename(imageUrl);
  const fullPath = path.join(env.uploadDir, filename);
  if (fs.existsSync(fullPath)) {
    fs.unlink(fullPath, () => {});
  }
}

// GET /api/items
const listItems = asyncHandler(async (req, res) => {
  const {
    type,
    category,
    location,
    status,
    search,
    sort = 'newest',
    page = 1,
    limit = 12,
    mine,
  } = req.query;

  const filter = {};
  if (type && ['lost', 'found'].includes(type)) filter.type = type;
  if (category && category !== 'all') filter.category = category;
  if (status && status !== 'all') filter.status = status;
  if (location) filter.location = { $regex: escapeRegex(location.trim()), $options: 'i' };

  if (mine === 'true' && req.user) {
    filter.reporter = req.user._id;
  }

  if (search && search.trim()) {
    const rx = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$or = [
      { title: rx },
      { description: rx },
      { location: rx },
      { locationDetail: rx },
      { color: rx },
      { brand: rx },
      { category: rx },
    ];
  }

  const sortMap = {
    newest: { createdAt: -1 },
    oldest: { createdAt: 1 },
    recent_event: { dateOccurred: -1 },
    title: { title: 1 },
  };
  const sortOrder = sortMap[sort] || sortMap.newest;

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 12));
  const skip = (pageNum - 1) * limitNum;

  const [items, total] = await Promise.all([
    Item.find(filter)
      .populate('reporter', 'name department')
      .sort(sortOrder)
      .skip(skip)
      .limit(limitNum)
      .lean(),
    Item.countDocuments(filter),
  ]);

  // Attach suggested match count per item so cards can display a Smart Match badge
  const itemIds = items.map((item) => item._id);
  const matchAgg = await Match.aggregate([
    {
      $match: {
        status: { $in: ['suggested', 'confirmed'] },
        $or: [{ lostItem: { $in: itemIds } }, { foundItem: { $in: itemIds } }],
      },
    },
    {
      $project: {
        items: ['$lostItem', '$foundItem'],
        score: 1,
      },
    },
    { $unwind: '$items' },
    { $match: { items: { $in: itemIds } } },
    {
      $group: {
        _id: '$items',
        matchCount: { $sum: 1 },
        topScore: { $max: '$score' },
      },
    },
  ]);

  const matchMap = new Map(matchAgg.map((m) => [String(m._id), m]));
  const enriched = items.map((item) => {
    const info = matchMap.get(String(item._id));
    return {
      ...item,
      matchCount: info ? info.matchCount : 0,
      topMatchScore: info ? info.topScore : 0,
    };
  });

  res.json({
    success: true,
    data: {
      items: enriched,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum) || 1,
      },
    },
  });
});

// GET /api/items/stats
const getPublicStats = asyncHandler(async (_req, res) => {
  const [totalItems, lostOpen, foundOpen, resolvedItems, totalMatches, pendingClaims] =
    await Promise.all([
      Item.countDocuments(),
      Item.countDocuments({ type: 'lost', status: 'open' }),
      Item.countDocuments({ type: 'found', status: 'open' }),
      Item.countDocuments({ status: 'resolved' }),
      Match.countDocuments({ status: { $in: ['suggested', 'confirmed'] } }),
      Claim.countDocuments({ status: 'pending' }),
    ]);

  res.json({
    success: true,
    data: {
      totalItems,
      lostOpen,
      foundOpen,
      resolvedItems,
      totalMatches,
      pendingClaims,
    },
  });
});

// GET /api/items/:id
const getItemById = asyncHandler(async (req, res) => {
  const item = await Item.findById(req.params.id).populate(
    'reporter',
    'name department email phone'
  );

  if (!item) {
    throw new ApiError(404, 'Item report not found.');
  }

  const itemObj = item.toJSON();
  // Protect reporter contact info unless viewer is owner, admin, or reporter allows it
  const isOwner = req.user && String(req.user._id) === String(item.reporter._id);
  const isAdmin = req.user && req.user.role === 'admin';
  if (!isOwner && !isAdmin) {
    if (item.contactPreference !== 'email') delete itemObj.reporter.email;
    if (item.contactPreference !== 'phone') delete itemObj.reporter.phone;
  }

  const matches = await populateMatchQuery(
    Match.find({
      $or: [{ lostItem: item._id }, { foundItem: item._id }],
      status: { $ne: 'dismissed' },
    }).sort({ score: -1 })
  ).limit(10);

  const claimCount = await Claim.countDocuments({ item: item._id });
  let userClaim = null;
  if (req.user) {
    userClaim = await Claim.findOne({ item: item._id, claimant: req.user._id }).sort({
      createdAt: -1,
    });
  }

  res.json({
    success: true,
    data: {
      item: itemObj,
      matches,
      claimCount,
      userClaim,
    },
  });
});

// POST /api/items
const createItem = asyncHandler(async (req, res) => {
  const {
    type,
    title,
    description,
    category,
    location,
    locationDetail,
    dateOccurred,
    color,
    brand,
    contactPreference,
  } = req.body;

  const imageUrl = req.file ? `/uploads/${req.file.filename}` : '';

  const item = await Item.create({
    type,
    title,
    description,
    category,
    location,
    locationDetail: locationDetail || '',
    dateOccurred: new Date(dateOccurred),
    color: color || '',
    brand: brand || '',
    contactPreference: contactPreference || 'platform',
    imageUrl,
    reporter: req.user._id,
  });

  // Immediately compute Smart Match Suggestions and notify both reporters
  const rawMatches = await generateMatchesForItem(item, { notify: true });
  const populatedMatches = rawMatches.length
    ? await populateMatchQuery(
        Match.find({ _id: { $in: rawMatches.map((m) => m._id) } }).sort({ score: -1 })
      )
    : [];

  const populatedItem = await Item.findById(item._id).populate('reporter', 'name department');

  res.status(201).json({
    success: true,
    message: populatedMatches.length
      ? `Report published! We found ${populatedMatches.length} potential Smart Match${populatedMatches.length > 1 ? 'es' : ''}.`
      : 'Report published successfully. We will notify you when a potential match is reported.',
    data: {
      item: populatedItem,
      matches: populatedMatches,
    },
  });
});

// PUT /api/items/:id
const updateItem = asyncHandler(async (req, res) => {
  const item = await Item.findById(req.params.id);
  if (!item) {
    throw new ApiError(404, 'Item report not found.');
  }

  const isOwner = String(item.reporter) === String(req.user._id);
  const isAdmin = req.user.role === 'admin';
  if (!isOwner && !isAdmin) {
    throw new ApiError(403, 'You do not have permission to update this report.');
  }

  const allowedFields = [
    'title',
    'description',
    'category',
    'location',
    'locationDetail',
    'dateOccurred',
    'color',
    'brand',
    'contactPreference',
  ];

  for (const field of allowedFields) {
    if (req.body[field] !== undefined) {
      item[field] = field === 'dateOccurred' ? new Date(req.body[field]) : req.body[field];
    }
  }

  if (req.body.status !== undefined && isAdmin) {
    item.status = req.body.status;
  }

  if (req.file) {
    removeUploadedFile(item.imageUrl);
    item.imageUrl = `/uploads/${req.file.filename}`;
  }

  await item.save();

  // Re-evaluate Smart Matches if item is still open
  let matches = [];
  if (item.status === 'open') {
    const rawMatches = await generateMatchesForItem(item, { notify: false });
    if (rawMatches.length) {
      matches = await populateMatchQuery(
        Match.find({ _id: { $in: rawMatches.map((m) => m._id) } }).sort({ score: -1 })
      );
    }
  }

  const updated = await Item.findById(item._id).populate('reporter', 'name department');

  res.json({
    success: true,
    message: 'Item report updated successfully.',
    data: { item: updated, matches },
  });
});

// DELETE /api/items/:id
const deleteItem = asyncHandler(async (req, res) => {
  const item = await Item.findById(req.params.id);
  if (!item) {
    throw new ApiError(404, 'Item report not found.');
  }

  const isOwner = String(item.reporter) === String(req.user._id);
  const isAdmin = req.user.role === 'admin';
  if (!isOwner && !isAdmin) {
    throw new ApiError(403, 'You do not have permission to delete this report.');
  }

  removeUploadedFile(item.imageUrl);

  await Promise.all([
    Match.deleteMany({ $or: [{ lostItem: item._id }, { foundItem: item._id }] }),
    Claim.deleteMany({ $or: [{ item: item._id }, { matchedItem: item._id }] }),
    Notification.deleteMany({ relatedItem: item._id }),
    Item.deleteOne({ _id: item._id }),
  ]);

  res.json({
    success: true,
    message: 'Item report deleted successfully.',
  });
});

module.exports = {
  listItems,
  getPublicStats,
  getItemById,
  createItem,
  updateItem,
  deleteItem,
};
