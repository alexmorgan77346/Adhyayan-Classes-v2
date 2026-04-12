# Firebase Rules — Adhyayan Classes VIGYANAM

## 1. Firestore Rules
**Firebase Console → Firestore Database → Rules**

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    // Helper: check if user is admin
    function isAdmin() {
      return request.auth != null &&
             request.auth.token.email == 'adhyayan@gmail.com';
    }

    // Helper: check if user is logged in
    function isLoggedIn() {
      return request.auth != null;
    }

    // ── Invite Codes ──────────────────────────────────────────
    // Admin can read/write. Students can only read (to verify code at signup).
    match /inviteCodes/{code} {
      allow read:   if isLoggedIn();
      allow write:  if isAdmin();
    }

    // ── User profiles / roles ─────────────────────────────────
    // Admin can write any user doc. Users can read their own.
    match /users/{email} {
      allow read:  if isLoggedIn() && (request.auth.token.email == email || isAdmin());
      allow write: if isAdmin();
    }

    // ── PDF Lock settings ─────────────────────────────────────
    // All logged-in users can read. Only admin can write.
    match /settings/{docId} {
      allow read:  if isLoggedIn();
      allow write: if isAdmin();
    }

    // ── Uploaded Content (videos, PDFs) ──────────────────────
    // Structure: content/{subjectId}_{classKey}/{section}/{docId}
    // All students can read. Only admin can write/delete.
    match /content/{subjectClass}/{section}/{docId} {
      allow read:   if isLoggedIn();
      allow create: if isAdmin();
      allow update: if isAdmin();
      allow delete: if isAdmin();
    }
  }
}
```

---

## 2. Firebase Storage Rules
**Firebase Console → Storage → Rules**

```javascript
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {

    // Helper: check admin email
    function isAdmin() {
      return request.auth != null &&
             request.auth.token.email == 'adhyayan@gmail.com';
    }

    function isLoggedIn() {
      return request.auth != null;
    }

    // ── Uploaded content (videos + PDFs) ─────────────────────
    // Path: uploads/{subject}/{class}/{section}/{filename}
    match /uploads/{subject}/{classKey}/{section}/{filename} {
      // Any logged-in student can read/stream
      allow read: if isLoggedIn();

      // Only admin can upload
      allow write: if isAdmin()
                   && request.resource.size < 500 * 1024 * 1024  // max 500 MB
                   && (
                     // videos for recorded section
                     (section == 'recorded' && request.resource.contentType.matches('video/.*'))
                     ||
                     // PDFs for all other sections
                     (section != 'recorded' && request.resource.contentType == 'application/pdf')
                   );

      // Only admin can delete
      allow delete: if isAdmin();
    }

    // Block everything else
    match /{allPaths=**} {
      allow read, write: if false;
    }
  }
}
```

---

## 3. Steps to Apply

### Firestore:
1. Go to [console.firebase.google.com](https://console.firebase.google.com)
2. Select project **dairy-6a448**
3. Left menu → **Firestore Database** → **Rules** tab
4. Paste the Firestore rules above → **Publish**

### Storage:
1. Same project → **Storage** → **Rules** tab
2. Paste the Storage rules above → **Publish**
3. If Storage isn't set up yet: **Storage → Get Started** → choose region → done

---

## 4. Firestore Collection Structure (reference)

```
inviteCodes/
  {CODE}/           active, createdAt, createdBy

users/
  {email}/          role: "admin" | "student"

settings/
  pdfLocks/         {lockKey: true/false}

content/
  physics_11/
    recorded/       {title, desc, url, storagePath, type, uploadedAt, uploadedBy}
    notes/          {title, url, storagePath, type, uploadedAt, uploadedBy}
    formulas/       ...
    diagrams/       ...
    practice/       ...
  physics_12/
    ...
  chemistry_11/
    ...
  (etc.)
```
