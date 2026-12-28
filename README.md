# Roomies

A home base for roommates: a chore planner and a notes board now, with grocery splitting and rent splitting next.

## Run it

```bash
npm install
npm run dev      # opens http://localhost:5173
npm run phone    # same, but phones on your Wi-Fi can open the "Network" address it prints
```

## Phone app (Expo Go)

The `mobile` folder is the phone version, built with Expo. Install Expo Go on your phone, connect it to the same Wi-Fi as your computer, then:

```bash
cd mobile
npm install
npx expo start   # scan the QR code: Camera app on iPhone, Expo Go on Android
```

It has the same chores and notes features as the website and shares its rules (`src/lib`, `src/data`). It saves its own copy of the data on the phone.

## What's built

The whole app looks like a fridge door, with everything held up by magnets, with a small sticky note menu that stays at the top and shows how many things are waiting for you. The profile icon at the top right switches which roommate you are, so you can try it from each person's view.

**Chores** (the page the app opens on)
- The page opens on a simple to-do list. The calendar and totals have their own views, and you click a chore to edit or delete it.
- Add a chore, assign it to a roommate or leave it for anyone, and optionally give it a due date and a repeat (daily, weekly, every 2 weeks, monthly).
- Or let roommates take turns: choose who's in and the order, and each repeat goes to the next person. Turns follow the calendar, so a missed or swapped turn doesn't shift everyone else's.
- The ✓ button marks a chore done and credits whoever is picked in the profile icon, even if the chore was assigned to someone else. Done chores stay at the top of the list, greyed out, for the rest of the day; tap ✓ again to undo. After that, repeating chores show their next date and one-time chores leave the list.
- The calendar shows finished chores (solid) and scheduled ones (dashed). Pick a day for details, or to undo a chore logged by mistake.
- "Who did what" counts chores per roommate, for this month or all time. Deleting a chore keeps its history.

**Notes**
- In the "Free" layout (the default) notes are loosely scattered. Choose "Aligned" for a neat grid.
- Drag a note anywhere on the board and it stays there (on a phone, press and hold first; on a keyboard, use the arrow keys). "Reset positions" puts them all back. Dragging is off while notes are aligned or grouped by person, but their positions are remembered.
- Notes mark themselves read after about 2 seconds on screen, or as soon as you click them. Once read, a note stays read. Unread notes have a small dot.
- React to a roommate's note with one of six emoji. Pick the same one again to remove it.
- Each note shows who wrote it and when, plus the icons of roommates who've read it. If they reacted, their emoji sits on their icon. Hover over an icon for the name.
- "+ Add" opens a blank sticky note: write up to 180 characters, and add it (Ctrl/⌘ + Enter also posts).
- "Filter" opens the options: filter by unread and by who wrote the note, and arrange notes newest first, oldest first, or grouped by person. Take down your own notes with the × in the corner.

## Where things live

```
src/
  App.jsx                 saved data, page switching and the profile icon
  components/Menu         the sticky note menu
  components/Board        board page: filters, layout, posting, read state
  components/StickyNote   one note, with read-by icons
  components/ReactButton  emoji reaction picker
  components/NewNote      the "write a note" pop-up
  components/Chores       chores page: to-do list, marking done, undo
  components/ChoreForm    the add/edit chore pop-up
  components/ChoreCalendar  month view and day details
  components/ChoreTotals  who-did-what table
  lib/id.js               makes ids for new notes and chores
  lib/notes.js            who still has to read a note
  lib/chores.js           chore dates, repeats, logging and totals
  hooks/useDrag           dragging notes with mouse, touch or arrow keys
  hooks/useSlidingList    slides chores to their new spot when the order changes
  hooks/useSeen           spots when a note has been on screen long enough to read
  hooks/useLocalStorage   saves data in the browser
  data/seed.js            roommates, sample notes, chores and chore history
```

## Next steps

- **Backend:** notes and chores are saved in your browser's localStorage, so each person only sees their own copy. A real shared board needs a backend (for example FastAPI + Postgres, or Supabase) with accounts and one "home" per group of roommates.
- **Groceries, Rent:** they aren't in the menu until they're built.
