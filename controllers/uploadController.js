const path = require('path');
const fs = require('fs');
const { Worker } = require('worker_threads');
const Agent = require('../models/Agent');
const User = require('../models/User');
const UserAccount = require('../models/UserAccount');
const LOB = require('../models/LOB');
const Carrier = require('../models/Carrier');
const Policy = require('../models/Policy');

function runUploadWorker(filePath) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(path.join(__dirname, '../workers/uploadWorker.js'), {
      workerData: { filePath }
    });
    worker.on('message', (msg) => {
      if (msg.error) reject(new Error(msg.error));
      else resolve(msg.rows);
    });
    worker.on('error', reject);
    worker.on('exit', (code) => {
      if (code !== 0) reject(new Error(`Worker stopped with code ${code}`));
    });
  });
}

async function insertRows(rows) {
  const stats = { agents: 0, users: 0, accounts: 0, lobs: 0, carriers: 0, policies: 0, errors: [] };

  for (const row of rows) {
    try {
      let agentId = null;
      if (row.agentName) {
        const agent = await Agent.findOneAndUpdate(
          { agentName: row.agentName },
          { $set: { agentName: row.agentName } },
          { upsert: true, new: true }
        );
        agentId = agent._id;
        stats.agents++;
      }

      let userId = null;
      if (row.firstName || row.email) {
        const userPayload = {
          firstName: row.firstName || 'Unknown',
          dob: row.dob,
          address: row.address,
          phoneNumber: row.phoneNumber,
          state: row.state,
          zipCode: row.zipCode,
          email: row.email,
          gender: row.gender,
          userType: row.userType
        };
        const existing = row.email
          ? await User.findOne({ email: row.email })
          : null;
        const user = existing
          ? await User.findByIdAndUpdate(existing._id, userPayload, { new: true })
          : await User.create(userPayload);
        userId = user._id;
        stats.users++;
      }

      let accountId = null;
      if (row.accountName && userId) {
        const acc = await UserAccount.findOneAndUpdate(
          { userId, accountName: row.accountName },
          { $set: { accountName: row.accountName, userId } },
          { upsert: true, new: true }
        );
        accountId = acc._id;
        stats.accounts++;
      }

      let lobId = null;
      if (row.category_name) {
        const lob = await LOB.findOneAndUpdate(
          { category_name: row.category_name },
          { $set: { category_name: row.category_name } },
          { upsert: true, new: true }
        );
        lobId = lob._id;
        stats.lobs++;
      }

      let carrierId = null;
      if (row.company_name) {
        const carrier = await Carrier.findOneAndUpdate(
          { company_name: row.company_name },
          { $set: { company_name: row.company_name } },
          { upsert: true, new: true }
        );
        carrierId = carrier._id;
        stats.carriers++;
      }

      if (row.policyNumber && userId) {
        await Policy.create({
          policyNumber: row.policyNumber,
          policyStartDate: row.policyStartDate,
          policyEndDate: row.policyEndDate,
          policyCategoryId: lobId,
          companyId: carrierId,
          userId
        });
        stats.policies++;
      }
    } catch (e) {
      stats.errors.push({ row: row.policyNumber || row.email || '?', message: e.message });
    }
  }

  return stats;
}

exports.upload = async (req, res) => {
  try {
    if (!req.file || !req.file.path) {
      return res.status(400).json({ success: false, message: 'No file uploaded' });
    }
    const filePath = req.file.path;
    const rows = await runUploadWorker(filePath);
    const stats = await insertRows(rows);
    try { fs.unlinkSync(filePath); } catch (_) {}
    res.json({
      success: true,
      message: 'Upload processed with worker threads',
      totalRows: rows.length,
      stats
    });
  } catch (err) {
    if (req.file && req.file.path && fs.existsSync(req.file.path)) {
      try { fs.unlinkSync(req.file.path); } catch (_) {}
    }
    res.status(500).json({ success: false, message: err.message });
  }
};
