const { Schema, model } = require('mongoose');

const incidentSchema = new Schema(
  {
    service: { type: Schema.Types.ObjectId, ref: 'Service', required: [true, 'Service is required'], index: true },
    title: { type: String, required: [true, 'Title is required'], trim: true, minlength: [3, 'Title is too short'], maxlength: 120 },
    description: { type: String, trim: true, maxlength: 1000 },
    severity: { type: String, enum: ['low', 'medium', 'high', 'critical'], default: 'medium' },
    status: { type: String, enum: ['open', 'investigating', 'resolved'], default: 'open' },
    resolvedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

module.exports = model('Incident', incidentSchema);
