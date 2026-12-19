const Service = require('../models/Service');
const Deployment = require('../models/Deployment');
const Incident = require('../models/Incident');
const pick = require('../utils/pick');
const httpError = require('../utils/httpError');

const FIELDS = ['name', 'environment', 'cloudProvider', 'owner', 'monthlyCost'];

exports.list = async (req, res) => {
  const filter = {};
  // String() stops clients sending objects like {"$ne": null} (NoSQL injection)
  if (req.query.environment) filter.environment = String(req.query.environment);
  if (req.query.status) filter.status = String(req.query.status);
  res.json(await Service.find(filter).sort({ createdAt: -1 }).lean());
};

exports.get = async (req, res) => {
  const service = await Service.findById(req.params.id).lean();
  if (!service) throw httpError(404, 'Service not found');
  res.json(service);
};

exports.create = async (req, res) => {
  res.status(201).json(await Service.create(pick(req.body, FIELDS)));
};

exports.update = async (req, res) => {
  const service = await Service.findByIdAndUpdate(req.params.id, pick(req.body, FIELDS), {
    new: true,
    runValidators: true,
  });
  if (!service) throw httpError(404, 'Service not found');
  res.json(service);
};

exports.remove = async (req, res) => {
  const service = await Service.findByIdAndDelete(req.params.id);
  if (!service) throw httpError(404, 'Service not found');
  // Cascade so we never leave orphaned records
  await Promise.all([Deployment.deleteMany({ service: service._id }), Incident.deleteMany({ service: service._id })]);
  res.status(204).end();
};
