const Deployment = require('../models/Deployment');
const Service = require('../models/Service');
const pick = require('../utils/pick');
const httpError = require('../utils/httpError');
const { recomputeServiceStatus } = require('../utils/serviceStatus');

exports.list = async (req, res) => {
  const filter = req.query.service ? { service: String(req.query.service) } : {};
  res.json(await Deployment.find(filter).populate('service', 'name environment').sort({ createdAt: -1 }).limit(200).lean());
};

exports.create = async (req, res) => {
  const body = pick(req.body, ['service', 'version', 'status', 'deployedBy', 'notes']);
  if (!(await Service.exists({ _id: body.service }))) throw httpError(404, 'Service not found');
  const deployment = await Deployment.create(body);
  await recomputeServiceStatus(deployment.service);
  res.status(201).json(deployment);
};

exports.remove = async (req, res) => {
  const deployment = await Deployment.findByIdAndDelete(req.params.id);
  if (!deployment) throw httpError(404, 'Deployment not found');
  await recomputeServiceStatus(deployment.service);
  res.status(204).end();
};
