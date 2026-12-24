# Contributing

Thanks for helping. Bug reports, fixes and ideas are all welcome.

## Before you start

- For a bug, open an issue with the username you looked up and what you saw.
- For anything bigger than a small fix, open an issue first so we can agree on it.

## Making a change

1. Fork the repository and follow [Run it yourself](README.md#run-it-yourself).
2. Make the change on a branch.
3. Run the checks:

   ```sh
   pnpm format && pnpm lint && pnpm typecheck && pnpm test && pnpm build
   ```

4. Open a pull request. For anything visible, add a screenshot at desktop and phone width.

## House rules

- Types go in `src/types/*.types.ts` and constants in `src/constants/*.constants.ts`. Import them from
  `@/types` and `@/constants`.
- Logic goes in `src/lib/<area>` and components in `src/components/<area>`.
- No code comments. Use a clear name or a smaller function instead.
- Change the database through `prisma/schema.prisma` with a new folder in `prisma/migrations`.
- Copy is short and plain: say what happens, in words anyone knows.
- Ask GitHub for as little as possible, and update the policy page when what we store changes.
- This Next.js version differs from older ones. Its guides are in `node_modules/next/dist/docs`.

By contributing you agree that your work is released under the [MIT licence](LICENSE).
