# ByDrop Alarm - Website

A modern, responsive marketing website for ByDrop Alarm built with Next.js 14, TypeScript, and CSS variables for theming.

## Features

- **Modern Stack**: Next.js 14 with App Router, TypeScript
- **Responsive Design**: Mobile-first, works on all devices
- **Performance**: Static export for fast Vercel deployment
- **Accessibility**: WCAG 2.1 AA compliant
- **SEO Ready**: Sitemap, robots.txt, Open Graph, Twitter cards
- **Theming**: CSS variables matching the app's design system

## Pages

- **Home** (`/`) - Hero, Features, Download sections
- **Privacy Policy** (`/privacy`) - Full privacy policy
- **Terms of Service** (`/terms`) - Complete terms of service

## Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn

### Installation

```bash
cd website
npm install
```

### Development

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Build for Production

```bash
npm run build
```

Output will be in the `out/` directory, ready for static hosting.

### Deploy to Vercel

1. Push this repository to GitHub
2. Import the repository in Vercel
3. Vercel will auto-detect Next.js and configure build settings
4. Deploy!

The `next.config.js` is configured for static export (`output: 'export'`) which is perfect for Vercel's static hosting.

## Project Structure

```
website/
├── src/
│   ├── app/
│   │   ├── layout.tsx          # Root layout with metadata
│   │   ├── page.tsx            # Home page
│   │   ├── globals.css         # Global styles with CSS variables
│   │   ├── privacy/
│   │   │   └── page.tsx        # Privacy Policy page
│   │   ├── terms/
│   │   │   └── page.tsx        # Terms of Service page
│   │   ├── sitemap.ts          # Auto-generated sitemap
│   │   └── robots.ts           # Robots.txt
│   ├── components/
│   │   ├── Header.tsx          # Navigation header
│   │   ├── Footer.tsx          # Site footer
│   │   ├── Hero.tsx            # Hero section
│   │   ├── Features.tsx        # Features grid
│   │   └── Download.tsx        # Download section
├── public/                     # Static assets (og-image.png, etc.)
├── package.json
├── tsconfig.json
├── next.config.js
└── .gitignore
```

## Design System

The website uses CSS variables that match the ByDrop Alarm app's design system:

- **Colors**: Obsidian theme (dark) with Crimson accent
- **Typography**: Inter font family
- **Spacing**: Consistent 8px base unit
- **Border Radius**: 12px default
- **Shadows**: Layered depth system

## Customization

### Colors

Edit CSS variables in `src/app/globals.css`:

```css
:root {
  --background: #090B10;
  --foreground: #F8FAFC;
  --primary: #FF3B5C;
  --secondary: #F59E0B;
  /* ... more variables */
}
```

### Content

Edit the content in:
- `src/components/Hero.tsx` - Hero section
- `src/components/Features.tsx` - Features list
- `src/components/Download.tsx` - Download section
- `src/app/privacy/page.tsx` - Privacy policy
- `src/app/terms/page.tsx` - Terms of service

### Images

Add images to `public/`:
- `og-image.png` (1200x630) - Open Graph image
- `favicon.ico` - Browser favicon
- App store badges, screenshots, etc.

## Deployment

### Vercel (Recommended)

1. Connect your GitHub repository to Vercel
2. Vercel auto-detects Next.js
3. Build command: `npm run build`
4. Output directory: `out`
5. Deploy!

### Other Static Hosts

The `next.config.js` outputs to `out/` directory:
```bash
npm run build
# Upload contents of /out to your static host
```

## License

MIT License - feel free to use for your own projects.