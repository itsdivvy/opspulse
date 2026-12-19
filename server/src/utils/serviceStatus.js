const Service = require('../models/Service');
const Incident = require('../models/Incident');
const Deployment = require('../models/Deployment');

/**
 * Core business rule: a service's health is DERIVED, never typed in by hand.
 *  - any open critical incident        -> down
 *  - any open high/medium incident     -> degraded
 *  - otherwise, latest deploy failed   -> degraded
 *  - otherwise                         -> healthy
 */
async function recomputeServiceStatus(serviceId) {
  const open = await Incident.find({ service: serviceId, status: { $ne: 'resolved' } }).select('severity').lean();
  let status = 'healthy';
  if (open.some((i) => i.severity === 'critical')) status = 'down';
  else if (open.some((i) => ['high', 'medium'].includes(i.severity))) status = 'degraded';
  else {
    const last = await Deployment.findOne({ service: serviceId }).sort({ createdAt: -1 }).select('status').lean();
    if (last && last.status === 'failed') status = 'degraded';
  }
  await Service.findByIdAndUpdate(serviceId, { status });
  return status;
}

module.exports = { recomputeServiceStatus };
