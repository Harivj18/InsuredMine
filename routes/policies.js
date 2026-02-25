const express = require('express');
const policyController = require('../controllers/policyController');

const router = express.Router();

router.get('/search', policyController.searchByUsername);
router.get('/aggregated-by-user', policyController.aggregatedByUser);

module.exports = router;
