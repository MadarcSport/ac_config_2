## Monosplit quoting

1. In **Info**, enter the customer, site address, postal code and construction year. Document renovations and override individual thermal properties where known.
2. In **Configuration**, add one room. Enter measured exposed areas (net of openings), equivalent glazing, design conditions, their source, airflow and internal gains. Zero means none; a blank means unknown. Without complete latent data the estimate is sensible only and no automatic capacity filter is applied.
3. Select a room in the sidebar or 3D view to revisit **Design hour & exposed surfaces**. Each room keeps its own measurements and estimate inputs; insulation overrides in **Info** apply to the building. Multi-room equipment previews use separate assumptions. Equipment selection and quotes require exactly one room: select a pair, choose a mounting wall, enter both equipment prices excluding tax and review installation rates.
4. In **Export**, save the single browser-local draft and print it or save it as PDF. Opening the draft displays the snapshot, not an editable project. Saving replaces it. The JSON download includes calculation inputs, results, equipment and prices. These files and the draft contain customer details.

This is preliminary cooling guidance, not winter sizing. Calibrate provisional defaults and confirm performance at the actual site before commercial use. See [the implementation guide](docs/SAAS_IMPLEMENTATION_GUIDE.md).

With the app running locally, run `node --test tests/api.test.mjs` (set `BASE_URL` if not using port 3000).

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

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
