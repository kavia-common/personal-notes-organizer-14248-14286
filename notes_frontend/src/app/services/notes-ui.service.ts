import { Injectable, computed, signal } from '@angular/core';
import { Note, NoteId } from '../models/note.model';
import { NotesApiService } from './notes-api.service';

/**
 * PUBLIC_INTERFACE
 * NotesUiService handles view state: selected note, search, and syncing with the mock API.
 */
@Injectable({ providedIn: 'root' })
export class NotesUiService {
  private _loading = signal(false);
  private _search = signal('');
  private _selectedId = signal<NoteId | null>(null);
  private _notes = signal<Note[]>([]);

  loading = this._loading.asReadonly();
  search = this._search.asReadonly();
  notes = this._notes.asReadonly();
  selectedId = this._selectedId.asReadonly();
  selectedNote = computed(() => this._notes().find(n => n.id === this._selectedId()) || null);

  constructor(private api: NotesApiService) {
    this.refresh();
  }

  /**
   * PUBLIC_INTERFACE
   * Refresh notes from API, applying current search query.
   */
  async refresh() {
    this._loading.set(true);
    try {
      const items = await this.api.listNotes(this._search());
      this._notes.set(items);
      // If selection was deleted or not set, ensure a valid selection
      if (items.length > 0 && (!this._selectedId() || !items.find(n => n.id === this._selectedId()))) {
        this._selectedId.set(items[0].id);
      } else if (items.length === 0) {
        this._selectedId.set(null);
      }
    } finally {
      this._loading.set(false);
    }
  }

  /**
   * PUBLIC_INTERFACE
   * Update the query used to filter notes.
   */
  async setSearch(query: string) {
    this._search.set(query);
    await this.refresh();
  }

  /**
   * PUBLIC_INTERFACE
   * Select a note by id for viewing/editing.
   */
  select(id: NoteId) {
    this._selectedId.set(id);
  }

  /**
   * PUBLIC_INTERFACE
   * Create a new note and select it.
   */
  async createNew() {
    const created = await this.api.createNote({ title: 'New note', content: '' });
    await this.refresh();
    this._selectedId.set(created.id);
  }

  /**
   * PUBLIC_INTERFACE
   * Persist changes to a note.
   */
  async save(note: Note) {
    await this.api.updateNote(note.id, {
      title: note.title,
      content: note.content,
      tags: note.tags,
    });
    await this.refresh();
    this._selectedId.set(note.id);
  }

  /**
   * PUBLIC_INTERFACE
   * Delete the selected note.
   */
  async delete(id: NoteId) {
    await this.api.deleteNote(id);
    await this.refresh();
  }
}
