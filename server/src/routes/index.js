const router = require('express').Router();
const mongoose = require('mongoose');
const httpError = require('../utils/httpError');
const services = require('../controllers/serviceController');
const deployments = require('../controllers/deploymentController');
const incidents = require('../controllers/incidentController');
const stats = require('../controllers/statsController');

// Runs for every route containing :id, so controllers can trust the id format.
router.param('id', (req, res, next, id) =>
  mongoose.isValidObjectId(id) ? next() : next(httpError(400, 'Invalid id format'))
);

router.get('/stats', stats.summary);

router.route('/services').get(services.list).post(services.create);
router.route('/services/:id').get(services.get).put(services.update).delete(services.remove);

router.route('/deployments').get(deployments.list).post(deployments.create);
router.delete('/deployments/:id', deployments.remove);

router.route('/incidents').get(incidents.list).post(incidents.create);
router.route('/incidents/:id').put(incidents.update).delete(incidents.remove);

module.exports = router;
