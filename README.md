This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

## User management on Firebase

Portal bans work on Spark using Firebase Hosting, Authentication, and Firestore. The Users page sets the profile status to Banned. Banned users can sign in to submit an appeal while Firestore rules block their access to concerns. In **Console → Appeals**, admins can reply or restore portal access, which marks the appeal Accepted. Users see replies in **Your appeals**. Accounts disabled directly in Firebase Authentication must be enabled there before they can sign in to appeal.

Review `firestore.rules` against any rules currently in the Firebase console before publishing it. Firebase deployment replaces the published rules, so merge any existing rules for features outside this app first. Build and deploy the Spark version with `npm run build` and `firebase deploy --only firestore:rules,hosting`.

The New user invitation flow still uses the optional `user-management` Cloud Functions codebase and requires Blaze. On Spark, users can register through the portal or an administrator can create an account in Firebase Authentication and send a password reset email from the console. Accounts created directly in Firebase Authentication need a matching `userProfile` to use the portal.

Profiles store the selected `userRole` document ID in `role_id` and the `userStatus` document ID in `status`. Registration needs one default role with code `user`, and bans need one status with code `banned`. Registration and appeal unbans prefer a status with code `active` and can fall back to a status named `Active` whose code does not mark it as banned or inactive. The rules restrict changes to `role_id`, `status`, and the older `status_id` field. Enable the Email/Password provider for registration and password reset emails.

Users can edit their name, phone, and student number in **Account**. They submit category, year level, and strand changes for approval. Managers and admins review them in **Console → Student requests**. Firestore creates the `studentProfileRequests` collection on first submission and applies approved changes to `userProfile`.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
