import { CommonModule, isPlatformBrowser } from '@angular/common';
import { Component, OnInit, computed, signal, inject, PLATFORM_ID } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NotesUiService } from '../../services/notes-ui.service';
import { Note } from '../../models/note.model';

/**
 * NotesPageComponent
 * Provides the main application page: sidebar, topbar, list panel, and detail editor.
 */
@Component({
  selector: 'app-notes-page',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './notes-page.component.html',
  styleUrl: './notes-page.component.css',
})
export class NotesPageComponent implements OnInit {
  protected searching = signal('');
  protected editing = signal(false);
  protected draft = signal<Note | null>(null);

  // initialize after ctor to avoid TS2729 ("used before initialization")
  notes!: NotesUiService['notes'];
  loading!: NotesUiService['loading'];
  selected!: NotesUiService['selectedNote'];

  lastSavedAt = signal<string | null>(null);
  wordCount = computed(() => {
    const content = this.draft()?.content ?? '';
    const words = content.trim().split(/\s+/).filter(Boolean);
    return words.length;
  });

  private readonly platformId = inject(PLATFORM_ID);
  private readonly isBrowser = isPlatformBrowser(this.platformId);

  // make service public so template can access methods like refresh()
  constructor(public ui: NotesUiService) {}

  async ngOnInit() {
    // wire signals now that ui is available
    this.notes = this.ui.notes;
    this.loading = this.ui.loading;
    this.selected = this.ui.selectedNote;

    await this.ui.refresh();
    this.syncDraft();
  }

  protected trackById = (_: number, n: Note) => n.id;

  protected selectNote(n: Note) {
    this.ui.select(n.id);
    this.editing.set(false);
    this.syncDraft();
  }

  protected async onCreate() {
    await this.ui.createNew();
    this.editing.set(true);
    this.syncDraft();
  }

  protected async onDelete(n: Note | null) {
    if (!n) return;
    const ok = this.isBrowser ? (globalThis as any).confirm?.(`Delete note "${n.title}"?`) : true;
    if (!ok) return;
    await this.ui.delete(n.id);
    this.editing.set(false);
    this.syncDraft();
  }

  protected async onSearch() {
    await this.ui.setSearch(this.searching());
  }

  protected startEdit() {
    if (!this.selected()) return;
    this.editing.set(true);
    this.syncDraft();
  }

  protected cancelEdit() {
    this.editing.set(false);
    this.syncDraft(); // revert
  }

  protected async saveEdit() {
    const d = this.draft();
    if (!d) return;
    await this.ui.save(d);
    this.lastSavedAt.set(new Date().toLocaleTimeString());
    this.editing.set(false);
    this.syncDraft();
  }

  protected onDraftTitle(v: string) {
    const d = this.draft();
    if (!d) return;
    this.draft.set({ ...d, title: v });
  }
  protected onDraftContent(v: string) {
    const d = this.draft();
    if (!d) return;
    this.draft.set({ ...d, content: v });
  }

  private syncDraft() {
    const s = this.selected();
    this.draft.set(s ? { ...s } : null);
  }
}
