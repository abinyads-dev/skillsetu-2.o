# AI Quiz Generator Setup Guide

## Prerequisites

1. **MongoDB**: Install MongoDB locally or use MongoDB Atlas
   - Local: Download from https://www.mongodb.com/try/download/community
   - Atlas: Create free cluster at https://cloud.mongodb.com

2. **Hugging Face API Key**: Get from https://huggingface.co/settings/tokens (**FREE!**)
   - Sign up for Hugging Face account (if you don't have one)
   - Go to Settings → Access Tokens
   - Create a new token with "Read" permissions
   - Copy the token (it starts with "hf_")

## Environment Variables

Add these to your `.env.local` file:

```env
# Hugging Face API Key (for quiz generation - FREE!)
HUGGINGFACE_API_KEY=your-huggingface-api-key-here

# MongoDB Connection String
MONGODB_URI=mongodb://localhost:27017/skillsetu
# Or for MongoDB Atlas: mongodb+srv://username:password@cluster.mongodb.net/skillsetu
```

## Features

- **Generate Quiz**: Click "Generate Quiz" on any document in the Library
- **AI-Powered**: Uses Hugging Face (Mistral-7B) to create relevant questions in the document's language
- **Editable Preview**: Review and edit questions before saving
- **Database Storage**: Quizzes are saved to MongoDB with document linkage
- **FREE**: No API costs with Hugging Face free tier (rate limited)

## API Endpoints

- `POST /api/generate-quiz` - Generate quiz from document
- `POST /api/save-quiz` - Save quiz to database

## Usage

1. Upload and translate a document
2. Go to Library page
3. Click "Generate Quiz" on any document
4. Review/edit questions in the preview modal
5. Click "Save Quiz" to store in database

## Quiz Structure

## Important Notes

- **Rate Limits**: Hugging Face free tier has usage limits. If you hit limits, wait a few minutes or upgrade to paid tier
- **Content Length**: Limited to ~2000 characters per document for free tier
- **Model**: Uses Mistral-7B-Instruct-v0.1 (good performance, free)
- **Languages**: Works with any language supported by the document