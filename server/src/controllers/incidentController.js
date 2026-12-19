const Incident = require('../models/Incident');
const Service = require('../models/Service');
const pick = require('../utils/pick');
const httpError = require('../utils/httpError');
const { recomputeServiceStatus } = require('../utils/serviceStatus');

exports.list = async (req, res) => {
  const filter = {};
  for (const key of ['status', 'severity', 'service']) if (req.query[key]) filter[key] = String(req.query[key]);
  res.json(await Incident.find(filter).populate('service', 'name environment').sort({ createdAt: -1 }).limit(200).lean());
};

exports.create = async (req, res) => {
  const body = pick(req.body, ['service', 'title', 'description', 'severity']);
  if (!(await Service.exists({ _id: body.service }))) throw httpError(404, 'Service not found');
  const incident = await Incident.create(body);
  await recomputeServiceStatus(incident.service);
  res.status(201).json(incident);
};

exports.update = async (req, res) => {
  const incident = await Incident.findById(req.params.id);
  if (!incident) throw httpError(404, 'Incident not found');
  incident.set(pick(req.body, ['title', 'description', 'severity', 'status']));
  // resolvedAt is set by the server so MTTR can be trusted
  incident.resolvedAt = incident.status === 'resolved' ? incident.resolvedAt || new Date() : null;
  await incident.save(); // save() runs schema validators
  await recomputeServiceStatus(incident.service);
  res.json(incident);
};

exports.remove = async (req, res) => {
  const incident = await Incident.findByIdAndDelete(req.params.id);
  if (!incident) throw httpError(404, 'Incident not found');
  await recomputeServiceStatus(incident.service);
  res.status(204).end();
};
