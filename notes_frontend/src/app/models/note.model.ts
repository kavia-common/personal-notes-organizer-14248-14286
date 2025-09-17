export type NoteId = string;

/**
 * PUBLIC_INTERFACE
 * A Note represents a single text note with metadata.
 */
export interface Note {
  /** Unique identifier for the note */
  id: NoteId;
  /** Note title displayed in lists */
  title: string;
  /** Note body content in plain text (markdown ready) */
  content: string;
  /** ISO string for creation timestamp */
  createdAt: string;
  /** ISO string for last update timestamp */
  updatedAt: string;
  /** Optional tags to group/filter notes */
  tags?: string[];
}
