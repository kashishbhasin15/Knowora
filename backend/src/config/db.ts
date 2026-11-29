import mongoose from 'mongoose'

export async function connectDatabase(uri: string) {
  if (!uri) throw new Error('MONGO_URI is missing')
  await mongoose.connect(uri)
  console.log('MongoDB connected')
}
