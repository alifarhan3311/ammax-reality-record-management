import mongoose from 'mongoose';

const transactionSchema = new mongoose.Schema({
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
  assignedAgent: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
  address: { type: String, required: true, trim: true }, agent: { type: String, trim: true },
  buyerAgent: { type: String, trim: true }, sellerAgent: { type: String, trim: true },
  closeOfDeal: String, salePrice: Number, buyer: { type: String, required: true, trim: true }, buyerNames: { type: [String], default: [] }, sellerNames: { type: [String], default: [] },
  acceptanceDate: String, dealNumber: String, email: { type: String, required: true, trim: true, lowercase: true },
  seller: String, sellerFirstName: String, sellerLastName: String, reviewer: { type: String, default: 'Unassigned' },
  type: { type: String, default: 'Purchase' }, dealRepresentation: { type: String, enum: ['', 'Selling Side', 'Listing Side', 'Both Side'], default: '' }, checklistType: { type: String, default: 'Buyer Side Sale' },
  office: String, subjectRemovalDate: String,
  mlsNumber: String, streetNumber: String, direction: String, streetName: String, unitNumber: String,
  postalCode: String, province: String, city: String, county: String, coBuyerAgent: String,
  officeLead: String, actualClosingDate: String, status: { type: String, default: 'Open Deal' },
  contacts: { type: mongoose.Schema.Types.Mixed, default: {} },
  commission: { type: mongoose.Schema.Types.Mixed, default: {} },
  checklist: { type: mongoose.Schema.Types.Mixed, default: [] },
  receipts: { type: mongoose.Schema.Types.Mixed, default: [] },
  invoices: { type: mongoose.Schema.Types.Mixed, default: [] },
  rentalStatement: { type: mongoose.Schema.Types.Mixed, default: {} }
}, { timestamps: true });

export default mongoose.model('Transaction', transactionSchema);
