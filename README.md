# Dinga Auto

Marketplace pentru mașini premium, construit cu Next.js și React. Este un prototip cu date demo.

## Pornire

Ai nevoie de Node.js 22 sau mai nou.

    npm install
    npm run dev

Pentru producție: `npm run build`, apoi `npm start`.

## Unde se schimbă lucrurile

- `lib/site.ts`: numele și domeniul
- `lib/data.ts`: mașini, dealeri și contracte demo
- `lib/store.ts`: starea aplicației, păstrată în localStorage
- `app/globals.css`: culori și stil

## Înainte de lansare

- autentificare reală și roluri verificate pe server
- bază de date și stocare pentru fotografii (acum totul rămâne în browserul vizitatorului)
- furnizor pentru istoricul VIN și verificarea CUI la ANAF
- termeni, politică de confidențialitate și regulament pentru licitații
- scoaterea `robots: noindex` din `app/layout.tsx`
