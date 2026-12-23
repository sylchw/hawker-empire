export const SAVE_TEXT = {
  months: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  resume: 'You left off in {date} with {cash}.',
  resumeNext: ' Next: {next}.',
  resumeFinished: 'You finished your run in {date} with {cash}.',
  backupSuggestion: 'You have played for an hour. Add the game to your home screen or copy a backup code, so Safari cannot clear your progress.',
  errors: {
    storageUnavailable: 'This browser is not letting the game save.',
    storageFull: 'There is no room left to save.',
    missing: 'There is no save in this slot.',
    corrupt: 'This save cannot be read.',
    future: 'This save is from a newer version of the game. Update the game to open it.',
    badSlot: 'Choose a slot from 1 to 3.',
    codeTooBig: 'This code is too big to be a save.',
    codeFormat: 'This does not look like a save code.',
    codeChecksum: 'This code is damaged. Check that you copied all of it.',
    codeShape: 'This code does not hold a valid save.',
  },
  notes: {
    replayMismatch: 'The saved state did not match its history, so the history was used.',
    replayFailed: 'The history could not be replayed, so the saved state was used.',
    needsMigration: 'This run was saved under older rules and needs updating before it can continue.',
  },
} as const;
