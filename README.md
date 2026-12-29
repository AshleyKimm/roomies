# Roomies

A home base for roommates: chores, notes, groceries and rent in one calm place. There's a website and a phone app, and they share the same home.

Built with [Claude Code](https://claude.com/claude-code).

**Try it:** [ashleykimm.github.io/roomies](https://ashleykimm.github.io/roomies/), then choose **Open the demo account**. It comes with sample roommates, chores, notes, groceries and rent. Every visitor gets their own copy, and **Reset demo** in the profile puts it back.

![Sign-in page with Google, email and a demo account](docs/screenshots/login.png)

| Chores | Calendar |
| --- | --- |
| ![To-do list with late chores and a Remind button](docs/screenshots/chores.png) | ![Month calendar of done and upcoming chores](docs/screenshots/calendar.png) |
| **Notes** | **Groceries** |
| ![Sticky notes showing who read them](docs/screenshots/notes.png) | ![Shopping list with bought items greyed out](docs/screenshots/groceries.png) |
| **Rent** | **Profile** |
| ![Each roommate's share of the rent and who has paid](docs/screenshots/rent.png) | ![Profile with a list of places to switch between](docs/screenshots/profile.png) |

On the phone:

![Chores, notes, groceries, rent and profile in the phone app](docs/screenshots/phone.png)

## What it does

**Chores** (the page the app opens on)
- Add a chore, give it to someone or leave it for anyone, and set a due date and a repeat.
- Or take turns: choose who and in what order, and each repeat goes to the next person.
- Tick a chore when it's done. It slides to the top of the list, greyed out, until tomorrow. Tick it again to undo.
- The calendar shows what was done and what's still to do.
- **Remind** a roommate whose chore is due or late. They see it at the top of the app until it's done or dismissed. You can also send the same words as a text.

**Notes**
- Sticky notes you can drag anywhere, or line up neatly. On a phone, press and hold first.
- A note counts as read after about 2 seconds on screen. You can see who has read it, and react with an emoji.
- Filter by unread or by person, and sort by newest, oldest or person.

**Groceries**
- One shared list. Tick things off as you buy them, then split the cost.

**Rent**
- Set the monthly total and due day, split equally or by different amounts, and tick your share when you've paid. Remind anyone who's late.
- Shared costs like the internet bill work out who owes whom, in as few payments as possible.
- Roomies only keeps track. It never moves money.

**Places**
- Moving often? Keep a list of every place you live, each with its own roommates, chores, notes, groceries and rent. Switch between them from your profile.
- Name each one however you like. Only you see the name.
- Moved out? Remove the old place. Your roommates there keep everything. If you were the last one, it's deleted for good.

**Accounts and profile**
- Sign in with Google or email on the website, and with email on the phone.
- Start a home and share its invite code, or join one with a code. Everyone in the home sees changes right away.
- Your display name, your places, the home's invite code, your roommates, signing out, and deleting your account.

## Run it

You need [Node.js](https://nodejs.org) 22 or newer.

```bash
npm install
npm run dev      # opens http://localhost:5173
```

For the phone app, install Expo Go on your phone, connect it to the same Wi-Fi as your computer, then:

```bash
cd mobile
npm install
npx expo start   # scan the QR code: Camera app on iPhone, Expo Go on Android
```

The demo account saves to that one device only. Homes you share with roommates need an account.

## Accounts and sharing

Signing in and sharing a home use [Firebase](https://console.firebase.google.com). It's already connected here, and on the live site.

Making your own copy of Roomies? Use your own Firebase project, so your data stays separate. There's a free plan, and it takes about 10 minutes:

1. Create a project.
2. **Authentication → Sign-in method:** turn on **Google** and **Email/Password**.
3. **Authentication → Settings → Authorized domains:** add `localhost` and the address of your website.
4. **Firestore Database:** create one in **production mode**, then paste [firestore.rules](firestore.rules) into its **Rules** tab and publish. Don't skip this: the rules are what keep other people out.
5. **Project settings → Your apps:** add a **Web app** and replace the config in [src/data/firebase.js](src/data/firebase.js). The config is safe to publish. A service account key is not, so never add one.

Google's sign-in window can't open inside Expo Go, so the phone app signs in with email and password. If you joined with Google, set a password in your profile on the website and use it on your phone.

## Security

- **You only see your own home.** The database checks every read and write against [firestore.rules](firestore.rules). The app itself is never trusted.
- **Invite codes** are random, can't be listed, and can be replaced at any time. Removing a roommate changes the code too.
- **Roommates are equals:** anyone in a home can edit its lists or remove someone, so only invite people you trust.
- **You can delete your account** from your profile. See the [privacy policy](PRIVACY.md).
- **The website** only runs its own code and only talks to Google and Firebase (a content security policy).

## Tests

```bash
npm test                # dates, turns, money, reminders and damaged data
npm run test:security   # break-in attempts and syncing, against a local copy of Firebase (needs Java 25)
npm run lint
```

The security tests act as a stranger, a signed-out visitor, a roommate and an ex-roommate, and try to read, change or take over a home. The syncing tests cover two people editing at once, lists that are too big, joining twice, and moving between places.

## How it evolved

**1. A cork board.** The first version was a notes board: pastel sticky notes, pushpins, handwriting, and roommates shown as emoji. Chores came next, on their own tab.

![Pastel notes pinned to a framed cork board](docs/screenshots/history/1-cork-board.png)

**2. The whole page as the board.** The board filled the screen, and the menu became sticky notes too. Notes could be dragged anywhere.

![Full-screen cork board with four large sticky notes as the menu](docs/screenshots/history/2-full-board.png)

**3. Chores first, with less on screen.** The cork texture was too much, so it went. Chores became the main page, and everything else moved out of the way.

![Plain tan board with one white chore list](docs/screenshots/history/3-minimal.png)

**4. A fridge door.** Same idea, new home: notes held up by magnets, with the menu on the freezer door. The phone app started here.

![Pale fridge door with colourful notes](docs/screenshots/history/4-fridge.png)

**5. Modern.** Still too colourful. The pastels and handwriting were replaced by greys, near-black and a single pale paper tone.

![Neutral grey page with a simple chore list](docs/screenshots/history/5-modern.png)

**6. A shared home.** Accounts, profiles, reminders, groceries and rent. The "Who did what" totals were removed: a scoreboard wasn't the point. Sign-in went live, with a demo account so anyone can look around first.

![White card held by a magnet, with a chore list and Remind buttons](docs/screenshots/history/6-shared-home.png)

**7. Simple and sleek.** The fridge handle and magnets went. Big titles, soft white groups, switches and sheets that slide up, like the apps already on your phone. The sticky-note menu and the paper notes stayed.

**8. For people who move a lot (now).** One account can hold several places, so a new sublet every term doesn't mean starting over.

## Where things live

```
src/                      the website
  App.jsx                 page switching, the menu bar and which screen to show
  components/             one file for each page and pop-up
  hooks/useHome           who lives here, who you are, your places, and the shared lists
  hooks/                  dragging, reading, sliding, reminding, saving
  lib/                    the rules both apps share: chores, money, reminders, syncing
  data/                   sample data and the Firebase config
mobile/                   the phone app (Expo)
  src/app/                one file for each page
  src/components/         pop-ups and shared pieces
  src/lib/store.js        the phone's version of useHome
firestore.rules           who can read and change what
firebase.json             settings for Firebase, including security headers for its hosting
tests/                    the tests above
```

## Update the live website

The live copy is the built site, kept in the `roomies` folder of [ashleykimm.github.io](https://github.com/AshleyKimm/ashleykimm.github.io). Run `npm run build`, then replace that folder with what's in `dist`.

## Before the app stores

What's left needs accounts that only the owner can create:

- [x] Connect Firebase
- [ ] Try the phone app on a real iPhone and Android phone
- [ ] Join the [Apple Developer Program](https://developer.apple.com/programs/) and [Google Play Console](https://play.google.com/console), which both charge a fee
- [ ] Build and submit with [EAS](https://docs.expo.dev/deploy/build-project/): `npx eas-cli@latest build`, then `npx eas-cli@latest submit`
- [ ] Fill in the store pages: screenshots, description, privacy answers and a support contact

Not built yet: notifications while the app is closed. They need a store build and a small server.
