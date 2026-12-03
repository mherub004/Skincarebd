# Firebase security setup

This branch prepares Firestore rules and safer product rendering. It does not change the live Firebase project.

## Required administrator claim

The Firestore rules permit product writes only to a signed-in user whose Firebase ID token contains the custom claim `admin: true`. The current browser UI alone is not an authorization boundary.

Before deploying the rules, assign that claim to the approved administrator UID from a trusted environment using the Firebase Admin SDK and Application Default Credentials. Never place a service-account key in this repository or browser code.

Example for a trusted local administrator environment:

```js
import { applicationDefault, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";

initializeApp({
  credential: applicationDefault(),
  projectId: "skincarebd-86462",
});

await getAuth().setCustomUserClaims("APPROVED_ADMIN_UID", { admin: true });
```

Replace `APPROVED_ADMIN_UID` with the verified UID of the intended administrator. Do not assign this claim to every authenticated user. The user must sign out and sign in again after the claim is assigned so the browser receives a refreshed ID token.

## Rules behavior

- Products: public read; create/update/delete only for the administrator custom claim.
- Orders: public create with bounded fields, a real product ID, matching product name/price, and a server timestamp. No client read, update, or delete access is granted to customer order records.
- Unmatched collections: denied by default.

The order form now stores the product document ID and uses Firestore `serverTimestamp()`, allowing rules to verify the selected product and timestamp.

## Before deployment

1. Inspect and back up the currently deployed Firestore rules in Firebase Console.
2. Confirm that the existing production data uses only the `products` and `orders` collections, or add explicit least-privilege matches for any other required collections.
3. Assign the admin claim to the verified administrator UID.
4. Test product reads, admin writes, rejected non-admin writes, order creation, and denied order reads in the Firebase Emulator Suite.
5. Only after approval, select the correct Firebase project and deploy only Firestore rules with `firebase deploy --only firestore:rules`.

No live Firebase rules, users, or data were changed by preparing this branch.
