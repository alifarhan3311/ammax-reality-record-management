import mongoose from 'mongoose';

const counterSchema = new mongoose.Schema({
  _id: String,
  seq: { type: Number, default: 0 },
  userId: mongoose.Schema.Types.ObjectId,
  transactionId: mongoose.Schema.Types.ObjectId,
  claimed: { type: Boolean, default: false }
});

export default mongoose.model('Counter', counterSchema);
