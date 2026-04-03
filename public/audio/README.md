# Audio Files

Place your audio files here. The AudioPlayer component will load audio from:
- `/api/audio/sample.mp3` - Generated or streamed from API
- `/audio/your-file.mp3` - Static file from public folder

## Setup Instructions

### Option 1: Use a Text-to-Speech API
Update `/app/api/audio/route.ts` to:
- Call Google Cloud Text-to-Speech
- Call AWS Polly
- Call Azure Speech
- Call ElevenLabs or similar

### Option 2: Add Static Audio Files
Place MP3 files in this `public/audio/` folder and update the URLs in:
- `/app/audio/page.tsx`
- `/app/dashboard/page.tsx`

### Option 3: Stream Audio from Backend
Generate audio in the `/app/api/audio/route.ts` endpoint and return it as a stream.
