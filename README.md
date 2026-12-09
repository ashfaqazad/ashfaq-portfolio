# AshfaqDev Portfolio

Personal portfolio of Ashfaque Azad, a full-stack developer (MERN + Python/FastAPI) who builds web apps, SaaS tools and AI agents.

🌐 **Live site:** https://ashfaqdev.vercel.app

## Features

**Responsive design** with animated sections (Framer Motion, GSAP).

**Contact form** handled by its own `/api/contact` route.

**Live AI chatbot** (Groq, with Ollama for local testing) that answers visitor questions and captures leads.

**Lead emails** over SMTP, or saved locally when SMTP is not configured.

## Tech Stack

Next.js 16, React 19, TypeScript, Tailwind CSS 4, Framer Motion, GSAP, Nodemailer

## Run Locally

```bash
git clone https://github.com/ashfaqazad/ashfaq-portfolio.git
cd ashfaq-portfolio
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000. Set the chatbot and email options in `.env.local` (see `.env.example`).

## Contact

Available for freelance work.

Portfolio: https://ashfaqdev.vercel.app

GitHub: https://github.com/ashfaqazad

ConvertLinx: https://convertlinx.com

PDFLinx: https://pdflinx.com
