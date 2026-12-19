const { Schema, model } = require('mongoose');

const serviceSchema = new Schema(
  {
    name: { type: String, required: [true, 'Service name is required'], trim: true, minlength: [2, 'Name is too short'], maxlength: 60 },
    environment: { type: String, enum: ['dev', 'staging', 'production'], default: 'production' },
    cloudProvider: { type: String, enum: ['aws', 'azure', 'gcp', 'on-prem'], required: [true, 'Cloud provider is required'] },
    owner: { type: String, trim: true, maxlength: 60, default: 'unassigned' },
    monthlyCost: { type: Number, min: [0, 'Cost cannot be negative'], default: 0 },
    // Derived automatically from incidents + deployments (see utils/serviceStatus.js)
    status: { type: String, enum: ['healthy', 'degraded', 'down'], default: 'healthy' },
  },
  { timestamps: true }
);

serviceSchema.index({ name: 1, environment: 1 }, { unique: true });

module.exports = model('Service', serviceSchema);
