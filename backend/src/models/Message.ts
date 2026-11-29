import mongoose, { Schema } from 'mongoose'

const messageSchema = new Schema({

  userId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },

  conversationId: {
    type: Schema.Types.ObjectId,
    ref: 'Conversation',
    required: true,
    index: true
  },

  role: {
    type: String,
    enum: ['user', 'assistant'],
    required: true
  },

  content: {
    type: String,
    required: true
  },

  result: {
    type: Schema.Types.Mixed
  }

}, { timestamps: true })

export const Message = mongoose.model(
  'Message',
  messageSchema
)