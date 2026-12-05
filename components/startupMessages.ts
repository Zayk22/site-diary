// Texts of the start-up and save-failure Notices (Requirements 8.6, 8.7, 8.8).
// The Notice adds its own first word ("Problem." or "Warning."), so none is written here.

export const STARTUP_MESSAGES = {
  /** 8.6: the saved text could not be read. The unreadable text is kept until a save works. */
  dataUnreadable:
    'Your saved data could not be read, so the app started empty. The unreadable text is still stored. Saving new data will replace it.',
  /** 8.7: a text save failed. The reason from the store is added as a short extra line. */
  notSaved:
    'Your data was not saved. Your work is still on the screen, but it will be lost if you close this page.',
  /** 8.8: IndexedDB could not be used. */
  photosUnavailable: 'Photos are not available on this device. You can still write your log.',
  /** Short reason shown next to the disabled photo button when the shell Notice is hidden. */
  photoButtonReason: 'Photo storage is off on this device, so photos cannot be added.',
  downloadButton: 'Download a backup',
  closeButton: 'Close',
} as const;
