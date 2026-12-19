const { Schema, model } = require('mongoose');

const deploymentSchema = new Schema(
  {
    service: { type: Schema.Types.ObjectId, ref: 'Service', required: [true, 'Service is required'], index: true },
    version: { type: String, required: [true, 'Version is required'], trim: true, maxlength: 40 },
    status: { type: String, enum: ['success', 'failed', 'rolled-back'], required: [true, 'Status is required'] },
    deployedBy: { type: String, trim: true, maxlength: 60, default: 'ci-pipeline' },
    notes: { type: String, trim: true, maxlength: 500 },
  },
  { timestamps: true }
);

module.exports = model('Deployment', deploymentSchema);
