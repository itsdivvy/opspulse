const Service = require('../models/Service');
const Incident = require('../models/Incident');
const Deployment = require('../models/Deployment');

const toMap = (rows) => Object.fromEntries(rows.map((r) => [r._id, r.count]));

exports.summary = async (req, res) => {
  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  const [byStatus, costRows, openBySeverity, deployRows, mttrRows] = await Promise.all([
    Service.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Service.aggregate([
      { $group: { _id: '$cloudProvider', cost: { $sum: '$monthlyCost' }, services: { $sum: 1 } } },
      { $sort: { cost: -1 } },
    ]),
    Incident.aggregate([{ $match: { status: { $ne: 'resolved' } } }, { $group: { _id: '$severity', count: { $sum: 1 } } }]),
    Deployment.aggregate([{ $match: { createdAt: { $gte: since } } }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
    Incident.aggregate([
      { $match: { status: 'resolved', resolvedAt: { $ne: null } } },
      { $group: { _id: null, avgMs: { $avg: { $subtract: ['$resolvedAt', '$createdAt'] } } } },
    ]),
  ]);

  const deploys = toMap(deployRows);
  const totalDeploys = Object.values(deploys).reduce((a, b) => a + b, 0);

  res.json({
    totalServices: Object.values(toMap(byStatus)).reduce((a, b) => a + b, 0),
    servicesByStatus: toMap(byStatus),
    totalMonthlyCost: costRows.reduce((sum, r) => sum + r.cost, 0),
    costByProvider: costRows.map((r) => ({ provider: r._id, cost: r.cost, services: r.services })),
    openIncidentsBySeverity: toMap(openBySeverity),
    deploymentsLast30Days: totalDeploys,
    deploymentSuccessRate: totalDeploys ? Math.round(((deploys.success || 0) / totalDeploys) * 100) : null,
    mttrMinutes: mttrRows[0] ? Math.round(mttrRows[0].avgMs / 60000) : null, // mean time to resolve
  });
};
