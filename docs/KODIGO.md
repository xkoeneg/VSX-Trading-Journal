# Kodigo: mga command para sa Claude

Para sa paglipat ng account o chat nang hindi nagpapaliwanag ulit.

## 1. Gumawa ng ISANG file na ise-send sa Claude

Lalabas ito sa folder na `context/` (halimbawa `context/trades.md`).

| Gusto mo                       | I-type mo                                             |
| ------------------------------ | ----------------------------------------------------- |
| Trade History                  | `npm run context -- trades`                           |
| Mas magaan na bersyon          | `npm run context -- trades --lean`                    |
| Dashboard                      | `npm run context -- dashboard`                        |
| Add / Edit Trade modal lang    | `npm run context -- add-trade`                        |
| Accounts                       | `npm run context -- accounts`                         |
| Settings / Profile             | `npm run context -- settings`                         |
| Sidebar / top bar              | `npm run context -- layout`                           |
| Bagong page                    | `npm run context -- newpage calendar`                 |
| Dalawang page sa isang file    | `npm run context -- trades add-trade`                 |
| Nakasulat na agad ang gusto mo | `npm run context -- trades --task "ayusin ang table"` |
| Tingnan lang ang laki          | idagdag ang `--dry` (walang gagawing file)            |
| Listahan ng lahat ng pangalan  | `npm run context -- --list`                           |

Iba pang opsyon: `--wide` (isama rin ang mga file na gumagamit ng page), `--ui` (isama ang shadcn
files), `--no-tests`, `--depth 2`.

Tapos: i-attach sa bagong chat ang file na `context/<pangalan>.md` at isulat ang gusto mong gawin.
Kung ginamit mo ang `--task`, attach na lang.

## 2. I-apply ang sagot ng Claude sa project

1. Kopyahin ang buong sagot ng Claude, i-save bilang `reply.md` sa project folder.
2. `npm run context:apply -- reply.md` (ipapakita ang mga papalitan, tatanungin ka, pindutin ang `y`)
3. Walang tanong: idagdag ang `--yes`. Naba-backup ang mga luma sa `context/backup-...`.

Kapag ZIP ang ibinigay ng Claude: i-unzip at ipatong sa project. Ang `package.json` ay hindi
awtomatikong binabago; sasabihin ng Claude kung ano ang idadagdag.

## 3. Pagkatapos ng bawat pagbabago

- `npm run check` (typecheck + lint + test); i-paste sa Claude kung may error.
- Kung may bagong `.sql` sa `supabase/`: i-run sa Supabase SQL Editor (ligtas i-run ulit).
- Kung may bagong package: `npm i <pangalan>`, tapos i-restart ang `npm run dev`.

## 4. Kapag lilipat ng Claude account

1. `npm run context -- <page> --task "<ano ang gagawin>"`
2. Bagong account, bagong chat, attach ang file.
3. Sa dulo ng session: sabihin sa Claude na i-update ang `docs/PROGRESS.md`.

## Mga karaniwang problema

- **"Nothing in src matches"**: mali ang pangalan. `npm run context -- --list`.
- **Masyadong malaki ang file**: gamitin ang `--lean`.
- **Hindi nakikita ang bagong package (Vite error)**: patayin ang `npm run dev` (`Ctrl + C`) at buksan ulit.
- **"Couldn't save"** pagkatapos ng update: malamang may SQL na hindi pa na-run (tingnan ang `docs/PROGRESS.md`).
