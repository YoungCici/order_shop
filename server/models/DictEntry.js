import mongoose from 'mongoose';

const dictEntrySchema = new mongoose.Schema(
  {
    category: { type: String, required: true, trim: true },
    code: { type: String, required: true, trim: true },
    label: { type: String, required: true, trim: true },
    value: { type: String, default: '', trim: true },
    sort: { type: Number, default: 0 },
    status: { type: Boolean, default: true },
    remark: { type: String, default: '' },
  },
  { timestamps: true }
);

dictEntrySchema.index({ category: 1, code: 1 }, { unique: true });
dictEntrySchema.index({ category: 1, sort: 1 });

const DictEntry = mongoose.model('DictEntry', dictEntrySchema);

export default DictEntry;
