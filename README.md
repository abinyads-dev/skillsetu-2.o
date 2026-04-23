# SkillSetu AI – Multilingual Localization Engine

## About

SkillSetu AI helps users upload documents and audio, translate them into 22+ Indian languages, generate quizzes, and learn interactively. It combines AI-powered translation, OCR, audio transcription, and intelligent quiz generation in one platform.

## Key Features

**Authentication & Dashboard**
- Secure login with Firebase, NextAuth, and Google OAuth
- Dashboard with upload stats, recent activity, and quick actions
- Floating AI assistant for guidance

**Upload & Translate**
- Support for PDFs, Word documents, and audio files (MP3, WAV)
- Choose from 22+ Indian languages
- Select domain (Academic, Professional, General, etc.)
- Automatic translation and transcription with OCR

**Library & Management**
- View all translated documents
- Retranslate, download, or delete content
- Complete activity history with Timeline view

**Learning**c
- Auto-generate quizzes from translated content
- Interactive quiz player with real-time feedback
- Track learning progress

## Supported Languages

Tamil, Hindi, Telugu, Bengali, Kannada, Malayalam, Marathi, Gujarati, Punjabi, Odia, Assamese, Urdu, Sanskrit, Konkani, Manipuri, Bodo, Santhali, Maithili, Dogri, Nepali, Kashmiri, Sindhi

## Tech Stack

**Frontend:** Next.js, React, Tailwind CSS, Framer Motion, Lucide React, Axios

**Backend:** Node.js, Express, MongoDB, Mongoose, Multer

**Processing:** pdf-parse, mammoth, sharp, Tesseract.js (OCR)

**AI & APIs:** Claude API, Google Translate, Deepgram, HuggingFace, OpenRouter

**Auth & DB:** Firebase, NextAuth, Google Auth

**Media:** FFmpeg

## How It Works

```
Upload → Select Language & Domain → Translate → 
Transcribe (OCR/Audio) → Download → Generate Quiz → Learn
```

## Quick Start

1. Clone and install:
   ```bash
   git clone <repository-url>
   npm install
   ```

2. Create `.env.local` with your API keys:
   ```
   MONGODB_URI=your_mongodb_uri
   CLAUDE_API_KEY=your_key
   GOOGLE_TRANSLATE_API_KEY=your_key
   NEXTAUTH_SECRET=your_secret
   FIREBASE_API_KEY=your_key
   # ... add other API keys
   ```

3. Run:
   ```bash
   npm run dev
   ```

4. Open [http://localhost:3000](http://localhost:3000)

## Environment Variables

Key variables needed:
- `MONGODB_URI` - Database connection
- `NEXTAUTH_SECRET` - Authentication secret
- `CLAUDE_API_KEY`, `GOOGLE_TRANSLATE_API_KEY`, `DEEPGRAM_API_KEY` - API keys
- `FIREBASE_*` - Firebase credentials
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` - OAuth credentials

## Future Improvements

- Translation accuracy evaluation
- Real-time OCR optimization
- Adaptive quizzes based on learning patterns
- Batch processing for multiple documents
- Advanced analytics dashboard
- Voice feedback system

## License

MIT License

## Contributing

Contributions are welcome! Follow the code style and submit pull requests.

## Support

For issues or questions, open a GitHub issue or contact the team.

---

**SkillSetu AI** - Empowering multilingual learning through AI-powered localization
