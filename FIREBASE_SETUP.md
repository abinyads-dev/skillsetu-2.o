# Firebase + Firestore Setup Guide

## 📋 Prerequisites

- Firebase installed: ✅ Already in your project
- Firebase Console access: https://console.firebase.google.com

## 🔧 Setup Instructions

### 1. Get Your Firebase Credentials

1. Go to [Firebase Console](https://console.firebase.google.com)
2. Click your project (or create one)
3. Click **Settings** (gear icon) → **Project Settings**
4. Copy your Web App config:
   ```
   API Key
   Auth Domain
   Project ID
   Storage Bucket
   Messaging Sender ID
   App ID
   Measurement ID
   ```

### 2. Update `.env.local`

Replace the placeholder values with your credentials:

```env
NEXT_PUBLIC_FIREBASE_API_KEY=your-actual-api-key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your-actual-project-id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your-sender-id
NEXT_PUBLIC_FIREBASE_APP_ID=your-app-id
NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID=your-measurement-id
```

### 3. Enable Firestore Database

1. In Firebase Console, go to **Firestore Database**
2. Click **Create Database**
3. Choose **Start in production mode** (or test mode for development)
4. Select your region (recommended: closest to your users)
5. Click **Create**

### 4. Enable Firebase Storage (Optional)

For uploading files:

1. In Firebase Console, go to **Storage**
2. Click **Get Started**
3. Set rules (test mode for development):
   ```
   allow read, write: if request.auth != null;
   ```
4. Click **Done**

### 5. Enable Authentication (Optional)

If using Firebase Auth:

1. In Firebase Console, go to **Authentication**
2. Click **Get Started**
3. Enable desired sign-in methods (Email/Password, Google, etc.)

---

## 📁 File Structure

```
lib/
├── firebase.ts          ← Configuration & initialization
├── firestore.ts         ← Database utility functions
└── translation.ts       ← (existing)

app/api/
├── uploads/
│   └── route.ts         ← Example API route

components/
└── UploadManager.tsx    ← Example client component

.env.local              ← Firebase credentials
```

---

## 🚀 Usage Examples

### Server-Side (API Routes)

```typescript
// app/api/documents/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { 
  addDocument, 
  queryDocuments, 
  updateDocument 
} from '@/lib/firestore';

export async function POST(request: NextRequest) {
  const body = await request.json();
  
  // Add document to Firestore
  const docId = await addDocument('documents', {
    title: body.title,
    content: body.content,
    userId: body.userId,
  });

  return NextResponse.json({ docId });
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const userId = searchParams.get('userId');

  // Query documents
  const docs = await queryDocuments('documents', 'userId', userId);
  
  return NextResponse.json(docs);
}
```

### Client-Side (React Components)

```typescript
'use client';

import { useState } from 'react';
import { queryDocuments } from '@/lib/firestore';

export default function MyComponent() {
  const [docs, setDocs] = useState([]);

  const loadDocs = async () => {
    // Fetch from API (recommended for client)
    const response = await fetch(`/api/documents?userId=user123`);
    const data = await response.json();
    setDocs(data);
  };

  return (
    <div>
      <button onClick={loadDocs}>Load Documents</button>
      {docs.map((doc) => (
        <div key={doc.id}>{doc.title}</div>
      ))}
    </div>
  );
}
```

---

## 📚 Firestore Utility Functions Available

| Function | Purpose |
|----------|---------|
| `addDocument(collection, data)` | Create new document |
| `getDocument(collection, docId)` | Get single document by ID |
| `queryDocuments(collection, field, value)` | Find documents by field |
| `updateDocument(collection, docId, data)` | Update existing document |
| `deleteDocument(collection, docId)` | Delete document |
| `uploadToStorage(path, file)` | Upload file to Firebase Storage |
| `batchWrite(operations)` | Batch multiple operations |

---

## 🔐 Security Rules

### Firestore Rules (Production)

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Users can only read/write their own documents
    match /uploads/{document=**} {
      allow read, write: if request.auth.uid == resource.data.userId;
    }
    
    // Public read access for documents
    match /documents/{document=**} {
      allow read: if true;
      allow write: if request.auth.uid == resource.data.userId;
    }
  }
}
```

### Storage Rules

```
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /uploads/{userId}/{allPaths=**} {
      allow read, write: if request.auth.uid == userId;
    }
  }
}
```

---

## 🐛 Troubleshooting

### "Missing NEXT_PUBLIC_FIREBASE_\*"
- Ensure all env variables are in `.env.local`
- **Restart dev server** after adding/modifying env variables
- Variables must start with `NEXT_PUBLIC_` to be accessible client-side

### "Firestore permission denied"
- Check Firestore Rules in Console
- Use test mode during development (unrestricted)
- Update rules with proper authentication checks

### "Cannot find module firebase/firestore"
- Run `npm install` to ensure dependencies are installed
- Restart VS Code if imports aren't recognized

### "Storage bucket not found"
- Enable Firebase Storage in Console
- Ensure storage bucket name matches env variable

---

## ✅ Next Steps

1. ✅ Configure env variables with your Firebase credentials
2. ✅ Enable Firestore in Firebase Console
3. ✅ Test API route: `POST /api/uploads`
4. ✅ Import UploadManager component in your page
5. ✅ Update Firestore security rules for production

---

## 📖 Official Documentation

- [Firebase SDK Docs](https://firebase.google.com/docs/web/setup)
- [Firestore Guide](https://firebase.google.com/docs/firestore)
- [Firebase Storage](https://firebase.google.com/docs/storage)
- [Firebase Authentication](https://firebase.google.com/docs/auth)
