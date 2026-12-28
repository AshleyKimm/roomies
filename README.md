# Roomies

A home base for roommates: a notes board and a chore planner now, with grocery splitting and rent splitting next.

## Run it

```bash
npm install
npm run dev      # opens http://localhost:5173
```

## What's built

**The board** (main page)
- The whole page is a cork board. The menu is a row of big sticky notes showing what's new for you, and everyone's notes are below as you scroll. On other pages the menu shrinks to a small row.
- In the "Free" layout (the default) notes are loosely scattered. Choose "Aligned" for a neat grid. Notes tilt toward your cursor when you hover over them.
- Drag a note anywhere on the board and it stays there (on a phone, press and hold first; on a keyboard, use the arrow keys). "Reset positions" puts them all back. Dragging is off while notes are aligned or grouped by person, but their positions are remembered.
- Notes mark themselves read after about 2 seconds on screen, or as soon as you click them. Once read, a note stays read. Unread notes have a pulsing pink dot.
- React to a roommate's note with one of six emoji. Pick the same one again to remove it.
- Each note shows who wrote it and when, plus a "Read by" row with every other roommate's icon: a green check means they've read it, faded means they haven't. If they reacted, their emoji replaces the check. Hover over an icon for the name.
- "+ New note" opens a blank sticky note: write up to 180 characters, pick a colour, and pin it (Ctrl/⌘ + Enter also posts).
- Filter by unread and by who wrote the note, and arrange notes newest first, oldest first, or grouped by person. Take down your own notes with the × in the corner.
- The "I'm" menu switches which roommate you are, so you can try the reading flow from each person's view.

**Chores**
- Add a chore, assign it to a roommate or leave it for anyone, and optionally give it a due date and a repeat (daily, weekly, every 2 weeks, monthly).
- Or let roommates take turns: choose who's in and the order, and each repeat goes to the next person. Turns follow the calendar, so a missed or swapped turn doesn't shift everyone else's.
- "I did it" credits whoever is picked in the "I'm" menu, even if the chore was assigned to someone else. Repeating chores move to their next date; one-time chores leave the list.
- The calendar shows finished chores (solid) and scheduled ones (dashed). Pick a day for details, or to undo a chore logged by mistake.
- "Who did what" counts chores per roommate, for this month or all time. Deleting a chore keeps its history.

## Where things live

```
src/
  App.jsx                 saved data, page switching and the "I'm" menu
  components/Menu         the sticky note menu
  components/Board        board page: filters, layout, posting, read state
  components/StickyNote   one note: tilt, read-by icons
  components/ReactButton  emoji reaction picker
  components/NewNote      the "write a note" pop-up
  components/Chores       chores page: to-do list, marking done, undo
  components/ChoreForm    the add/edit chore pop-up
  components/ChoreCalendar  month view and day details
  components/ChoreTotals  who-did-what table
  lib/notes.js            who still has to read a note
  lib/chores.js           chore dates, repeats, logging and totals
  hooks/useDrag           dragging notes with mouse, touch or arrow keys
  hooks/useSeen           spots when a note has been on screen long enough to read
  hooks/useLocalStorage   saves data in the browser
  data/seed.js            roommates, colours, starting notes and chores
```

## Next steps

- **Backend:** notes and chores are saved in your browser's localStorage, so each person only sees their own copy. A real shared board needs a backend (for example FastAPI + Postgres, or Supabase) with accounts and one "home" per group of roommates.
- **Groceries, Rent:** their menu notes are in place and marked "coming soon".
