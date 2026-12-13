# Frame · Instagram Clone

A server-rendered photo journal built with **Node.js, Express, EJS and MongoDB**. Create a profile, share photos with captions and find other photographers by their handles.

![Frame registration page](docs/signup.jpg)

[Mobile registration](docs/mobile.jpg) · [Feed](docs/feed.jpg) · [Profile](docs/profile.jpg)

## Run locally

Use Node.js 22.13+, npm and a running MongoDB instance.

```sh
npm ci
cp .env.example .env
node -p "require('node:crypto').randomBytes(32).toString('hex')"
```

In PowerShell, use `Copy-Item .env.example .env`. Set `SESSION_SECRET` to the generated value, and adjust `MONGODB_URI` if needed. Start the app with `npm run dev` and open [localhost:3000](http://localhost:3000). Use `npm start` to run without file watching.

## Explore the app

1. Register with a unique username. Add an avatar and bio in **Edit profile**.
2. Pick **+ Post**, choose a JPEG, PNG or WebP up to 5 MB, preview it and add a caption.
3. Like or unlike a post. Open the author's profile to browse their photos.
4. Use **Search** to match a username prefix. Sign out from your own profile.

## Design decisions

- Passport authenticates readers. MongoDB stores sessions keyed to the account ID, so a handle change preserves the session.
- The feed uses actual post counts and dates. Search returns public profile fields only.
- Multer bounds the upload size. The server checks file signatures, creates a unique filename and writes to `public/images/uploads`.
- Uploaded files are publicly addressable and excluded from Git. Back up existing uploads before switching versions. Use persistent storage for hosting.

Production cookies require HTTPS. Run behind a properly configured HTTPS server before deploying. This portfolio app does not include stories, messaging or follower relationships.

## Tests and credits

Run `npm test` for file-type detection, public page rendering and guest access checks. The screenshots use a local test account and sample photos.

The signup portraits use the original project's Unsplash references [one](https://images.unsplash.com/photo-1531746020798-e6953c6e8e04) and [two](https://images.unsplash.com/photo-1570158268183-d296b2892211). DM Sans is distributed under the [SIL Open Font License](public/fonts/OFL.txt).
