# Engineering notes

See [BUILD_LOG.md](BUILD_LOG.md) for dated work. All development so far happened on December 19.

- Chose pure TypeScript and a checked-in price ledger so model arithmetic is inspectable. Treat cache and batch as sequential changes on the selected plan.
- Built the manual editor and server paths for AI, leads, snapshots and PNG previews. Added a static preview for GitHub Pages.
- Replaced a nonexistent font subset import after Vite failed. Reran the production build.
- Verified the local application with Chrome. Captured the two-line report, input form, expanded comparisons and mobile layout.
- Fixed a malformed heading string after formatting failed. Replaced a numeric DeepSeek fixture after the Mistral catalog expansion broke its assumption.
- Added mock provider tests against SQLite. Recorded AI use and remaining evidence gaps in [RETRO.md](RETRO.md).

- Validated Gemini extraction locally and on Vercel. Linked production-only private Blob storage, tested concurrency and switched the mobile audit target to Vercel. Bundled DM Sans after discovering that the cloud runtime returned a solid color card without system fonts.
