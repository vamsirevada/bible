export interface Book {
  id: string;
  name: string;
  chapters: number;
  testament: 'Old' | 'New';
}

export interface Verse {
  number: number;
  text: string;
}

export interface ChapterContent {
  bookId: string;
  chapterNumber: number;
  verses: Verse[];
  language: string;
}

export enum ViewType {
  HOME = 'HOME',
  BOOK = 'BOOK',
  CHAPTER = 'CHAPTER',
  SEARCH = 'SEARCH',
  BOOKMARKS = 'BOOKMARKS'
}

export interface NavigationState {
  view: ViewType;
  bookId?: string;
  chapter?: number;
}

export interface Settings {
  darkMode: boolean;
  fontSize: number; // 1 (small) to 3 (large)
  language: string;
}

export interface Bookmark {
  id: string;
  bookId: string;
  chapter: number;
  verse: number;
  text: string;
  timestamp: number;
}
