import { Injectable, inject, PLATFORM_ID, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Note, NoteId } from '../models/note.model';

/**
 * PUBLIC_INTERFACE
 * NotesApiService simulates a REST API for notes.
 * Replace the internals with real HTTP calls when wiring to a backend.
 */
@Injectable({ providedIn: 'root' })
export class NotesApiService {
  private readonly storageKey = 'ocean-notes:data:v1';
  private readonly platformId = inject(PLATFORM_ID);
  private readonly isBrowser = isPlatformBrowser(this.platformId);

  // In-memory state (signals make change detection straightforward)
  private _notes = signal<Note[]>(this.loadInitial());
  // readonly accessor for components
  notes = this._notes.asReadonly();

  private loadInitial(): Note[] {
    try {
      if (this.isBrowser) {
        const raw = (globalThis as any).localStorage?.getItem(this.storageKey);
        if (raw) return JSON.parse(raw) as Note[];
      }
    } catch {
      // ignore storage issues
    }
    // Seed with a few sample notes
    const now = new Date().toISOString();
    return [
      {
        id: this.uuid(),
        title: 'Welcome to Ocean Notes',
        content:
          'This is your personal space to capture thoughts, ideas, and tasks.\n\n- Create a new note using the New button\n- Click a note to edit it\n- Use the search bar to quickly find content\n\nEnjoy a calm, focused experience.',
        createdAt: now,
        updatedAt: now,
        tags: ['welcome', 'tips'],
      },
      {
        id: this.uuid(),
        title: 'Meeting prep checklist',
        content:
          'Agenda:\n1. Goals\n2. Roadmap\n3. Risks\n\nAction items:\n- Draft slides\n- Share doc\n- Follow-ups',
        createdAt: now,
        updatedAt: now,
        tags: ['work'],
      },
    ];
  }

  private persist() {
    try {
      if (this.isBrowser) {
        (globalThis as any).localStorage?.setItem(this.storageKey, JSON.stringify(this._notes()));
      }
    } catch {
      // ignore storage issues
    }
  }

  /**
   * PUBLIC_INTERFACE
   * Mimics GET /notes with optional query filtering by search term.
   */
  async listNotes(query?: string): Promise<Note[]> {
    await this.simulateLatency();
    let results = this._notes();
    if (query?.trim()) {
      const q = query.toLowerCase();
      results = results.filter(n =>
        n.title.toLowerCase().includes(q) ||
        n.content.toLowerCase().includes(q) ||
        (n.tags ?? []).some(t => t.toLowerCase().includes(q))
      );
    }
    // Return newest first
    return results.slice().sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  /**
   * PUBLIC_INTERFACE
   * Mimics GET /notes/:id
   */
  async getNote(id: NoteId): Promise<Note | undefined> {
    await this.simulateLatency();
    return this._notes().find(n => n.id === id);
  }

  /**
   * PUBLIC_INTERFACE
   * Mimics POST /notes
   */
  async createNote(payload: Pick<Note, 'title' | 'content' | 'tags'>): Promise<Note> {
    await this.simulateLatency();
    const now = new Date().toISOString();
    const note: Note = {
      id: this.uuid(),
      title: payload.title?.trim() || 'Untitled',
      content: payload.content ?? '',
      createdAt: now,
      updatedAt: now,
      tags: payload.tags ?? [],
    };
    this._notes.update(arr => [note, ...arr]);
    this.persist();
    return note;
  }

  /**
   * PUBLIC_INTERFACE
   * Mimics PUT /notes/:id
   */
  async updateNote(id: NoteId, changes: Partial<Pick<Note, 'title' | 'content' | 'tags'>>): Promise<Note | undefined> {
    await this.simulateLatency();
    let updated: Note | undefined;
    this._notes.update(arr => {
      return arr.map(n => {
        if (n.id !== id) return n;
        updated = {
          ...n,
          ...changes,
          title: (changes.title ?? n.title).trim() || 'Untitled',
          updatedAt: new Date().toISOString(),
        };
        return updated!;
      });
    });
    this.persist();
    return updated;
  }

  /**
   * PUBLIC_INTERFACE
   * Mimics DELETE /notes/:id
   */
  async deleteNote(id: NoteId): Promise<void> {
    await this.simulateLatency();
    this._notes.update(arr => arr.filter(n => n.id !== id));
    this.persist();
  }

  /**
   * Simulate small network delay to emulate real-world UX.
   */
  private simulateLatency(): Promise<void> {
    return new Promise(res => {
      if (this.isBrowser) {
        (globalThis as any).setTimeout(res, 120);
      } else {
        // Immediate on server
        res();
      }
    });
  }

  private uuid(): string {
    if (this.isBrowser && (globalThis as any).crypto?.randomUUID) {
      return (globalThis as any).crypto.randomUUID();
    }
    // Fallback simple UUID for non-browser
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
      const r = (Math.random() * 16) | 0;
      const v = c === 'x' ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  }
}
