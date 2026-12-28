export const isUnread = (note, me) => note.from !== me && !note.readBy.includes(me)
