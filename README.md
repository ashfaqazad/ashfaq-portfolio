# AshfaqDev: Portfolio of Ashfaque Ahmed

Personal portfolio of **Ashfaque Ahmed Bhutto**, a full-stack developer who builds web apps, SaaS tools and AI agents.

**Live:** https://ashfaqdev.vercel.app

## What's on the site

One page with these sections:

- **Hero**: intro, rotating role titles, quick stats and a CV download
- **About**: short bio and highlights
- **Skills**: frontend, backend and tools
- **Services**: UI/UX, web development, API integration, AI agents
- **Projects**: 13 projects with an All / Full-Stack / Front-End filter and a detail popup. Highlights include PDF Linx, ConvertLinx and three AI agent demos.
- **Testimonials**: client reviews
- **Contact**: contact form (sent through [FormSubmit](https://formsubmit.co)), plus email, LinkedIn and WhatsApp links

## Tech stack

- [Next.js 16](https://nextjs.org) (App Router) with React 19 and TypeScript
- Tailwind CSS v4 and inline / styled-jsx styles
- GSAP and Framer Motion for animations
- `next/image` for optimized images, `next/font` for the Plus Jakarta Sans font
- Deployed on [Vercel](https://vercel.com)

## Project structure

```
app/
  layout.tsx            # fonts, SEO metadata (title, Open Graph, Twitter, canonical)
  page.tsx              # puts the sections together, Person JSON-LD for Google
  opengraph-image.tsx   # generated 1200x630 share card (also used for Twitter)
  robots.ts, sitemap.ts # robots.txt and sitemap.xml
  globals.css           # colors, base styles, reduced-motion support
components/             # one file per section (Hero, About, Projects, ...)
lib/site.ts             # the site's public URL
public/CV.pdf           # downloadable CV
public/Images/          # project screenshots and profile photo (WebP/JPG)
```

## Run it locally

Requires Node.js 20 or newer.

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

Other commands:

```bash
npm run build   # production build
npm run start   # serve the production build
npm run lint    # ESLint
```

## Configuration

| Variable | What it does |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | Public URL used for canonical links, the sitemap and share previews. Defaults to `https://ashfaqdev.vercel.app`. Set it when moving to a custom domain. |

## Editing content

- **Projects:** edit the `projects` array at the top of `components/Projects.tsx`. Put screenshots in `public/Images/`, preferably as WebP under ~200 KB.
- **Testimonials:** edit the `testimonials` array in `components/Testimonials.tsx`.
- **Contact details:** `components/Contact.tsx` and `components/Footer.tsx`.
- **Hero stats:** the `stats` array in `components/Hero.tsx`.

## Deployment

Every push to `main` deploys to production on Vercel automatically. Other branches get preview deployments.
