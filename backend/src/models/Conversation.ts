import mongoose, { Schema } from 'mongoose'

const conversationSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, default: 'New conversation', maxlength: 160 },
}, { timestamps: true })

export const Conversation = mongoose.model('Conversation', conversationSchema)
