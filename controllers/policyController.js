const User = require('../models/User');
const Policy = require('../models/Policy');
const LOB = require('../models/LOB');
const Carrier = require('../models/Carrier');

exports.searchByUsername = async (req, res) => {
  try {
    const { username } = req.query;
    if (!username || typeof username !== 'string' || !username.trim()) {
      return res.status(400).json({ success: false, message: 'Query parameter "username" (first name) is required' });
    }
    const name = username.trim();
    const users = await User.find({
      firstName: { $regex: new RegExp(name, 'i') }
    }).lean();
    if (!users.length) {
      return res.json({ success: true, data: [], message: 'No users or policies found for this username' });
    }
    const userIds = users.map(u => u._id);
    const policies = await Policy.find({ userId: { $in: userIds } })
      .populate('policyCategoryId', 'category_name')
      .populate('companyId', 'company_name')
      .populate('userId', 'firstName email')
      .lean();
    res.json({ success: true, data: policies });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.aggregatedByUser = async (req, res) => {
  try {
    const aggregated = await Policy.aggregate([
      { $lookup: { from: 'users', localField: 'userId', foreignField: '_id', as: 'user' } },
      { $unwind: { path: '$user', preserveNullAndEmptyArrays: true } },
      { $lookup: { from: 'lobs', localField: 'policyCategoryId', foreignField: '_id', as: 'category' } },
      { $unwind: { path: '$category', preserveNullAndEmptyArrays: true } },
      { $lookup: { from: 'carriers', localField: 'companyId', foreignField: '_id', as: 'carrier' } },
      { $unwind: { path: '$carrier', preserveNullAndEmptyArrays: true } },
      {
        $group: {
          _id: '$userId',
          user: { $first: '$user' },
          policies: {
            $push: {
              policyNumber: '$policyNumber',
              policyStartDate: '$policyStartDate',
              policyEndDate: '$policyEndDate',
              category: '$category.category_name',
              company: '$carrier.company_name'
            }
          },
          policyCount: { $sum: 1 }
        }
      },
      { $sort: { policyCount: -1 } },
      { $project: { userId: '$_id', user: 1, policies: 1, policyCount: 1, _id: 0 } }
    ]);
    res.json({ success: true, data: aggregated });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
