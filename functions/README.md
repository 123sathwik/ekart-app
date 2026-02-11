# Firebase Cloud Functions Setup

## Installation

1. Navigate to the functions directory:
```bash
cd functions
npm install
```

## Configuration

### Email Setup (Gmail)

1. Open `functions/index.js`
2. Replace the following placeholders:
   - `your-email@gmail.com` → Your Gmail address (appears 2 times)
   - `your-app-password` → Your Gmail App Password

### Getting Gmail App Password

1. Go to [Google Account Security](https://myaccount.google.com/security)
2. Enable 2-Step Verification if not already enabled
3. Search for "App Passwords"
4. Generate a new app password for "Mail"
5. Copy the 16-character password
6. Use this password in the `auth.pass` field

## Deployment

Deploy the function to Firebase:
```bash
firebase deploy --only functions
```

## Testing Locally

Run the Firebase emulator:
```bash
cd functions
npm run serve
```

## Update Mobile App

Add `userEmail` field to orders when creating them in the mobile app:

```typescript
await addDoc(collection(db, "orders"), {
  userId: user.uid,
  userEmail: user.email, // Add this line
  items: cartItems,
  total: totalAmount,
  status: "placed",
  createdAt: serverTimestamp()
});
```

## Monitoring

View function logs:
```bash
firebase functions:log
```

Or view in Firebase Console:
https://console.firebase.google.com → Functions → Logs

## Troubleshooting

- **Email not sending**: Check email credentials and app password
- **Function not triggering**: Verify Firestore trigger path matches "orders/{orderId}"
- **Missing email**: Ensure `userEmail` field is added to order documents
- **Gmail blocked**: Enable "Less secure app access" or use App Passwords
