const Batch = require('./batch.model');
const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
exports.buildQuery = (params) => {
  const query = { status: 'open' };
  if (params.search) query.$or = [
    { title: { $regex: escapeRegex(params.search), $options: 'i' } },
    { cropName: { $regex: escapeRegex(params.search), $options: 'i' } }
  ];
  if (params.category) query.category = params.category;
  if (params.district) query.district = params.district;
  if (params.available === 'true') query.availableKg = { $gt: 0 };
  return query;
};
exports.sortMap = {
  'price-asc': { pricePerKg: 1 },
  'price-desc': { pricePerKg: -1 },
  'harvest-asc': { harvestDate: 1 },
  newest: { createdAt: -1 }
};
exports.list = async (params) => {
  const page = Math.max(1, Number(params.page) || 1);
  const limit = Math.min(30, Math.max(1, Number(params.limit) || 9));
  const query = exports.buildQuery(params);
  const sort = exports.sortMap[params.sort] || { createdAt: -1 };
  const [batches, total] = await Promise.all([
    Batch.find(query).sort(sort).skip((page - 1) * limit).limit(limit),
    Batch.countDocuments(query)
  ]);
  return { batches, total, page, totalPages: Math.ceil(total / limit) };
};
