import { Book } from './types';

export const LANGUAGES = [
  { code: 'English', label: 'English' },
  { code: 'Hindi', label: 'Hindi' },
  { code: 'Malayalam', label: 'Malayalam' },
  { code: 'Tamil', label: 'Tamil' },
  { code: 'Telugu', label: 'Telugu' },
];

export const OLD_TESTAMENT: Book[] = [
  { id: 'Gen', name: 'Genesis', chapters: 50, testament: 'Old' },
  { id: 'Exo', name: 'Exodus', chapters: 40, testament: 'Old' },
  { id: 'Lev', name: 'Leviticus', chapters: 27, testament: 'Old' },
  { id: 'Num', name: 'Numbers', chapters: 36, testament: 'Old' },
  { id: 'Deu', name: 'Deuteronomy', chapters: 34, testament: 'Old' },
  { id: 'Jos', name: 'Joshua', chapters: 24, testament: 'Old' },
  { id: 'Jdg', name: 'Judges', chapters: 21, testament: 'Old' },
  { id: 'Rut', name: 'Ruth', chapters: 4, testament: 'Old' },
  { id: '1Sa', name: '1 Samuel', chapters: 31, testament: 'Old' },
  { id: '2Sa', name: '2 Samuel', chapters: 24, testament: 'Old' },
  { id: '1Ki', name: '1 Kings', chapters: 22, testament: 'Old' },
  { id: '2Ki', name: '2 Kings', chapters: 25, testament: 'Old' },
  { id: '1Ch', name: '1 Chronicles', chapters: 29, testament: 'Old' },
  { id: '2Ch', name: '2 Chronicles', chapters: 36, testament: 'Old' },
  { id: 'Ezr', name: 'Ezra', chapters: 10, testament: 'Old' },
  { id: 'Neh', name: 'Nehemiah', chapters: 13, testament: 'Old' },
  { id: 'Est', name: 'Esther', chapters: 10, testament: 'Old' },
  { id: 'Job', name: 'Job', chapters: 42, testament: 'Old' },
  { id: 'Psa', name: 'Psalms', chapters: 150, testament: 'Old' },
  { id: 'Pro', name: 'Proverbs', chapters: 31, testament: 'Old' },
  // ... Simplified for brevity, usually full list here. 
  // Adding major ones for demo structure
  { id: 'Isa', name: 'Isaiah', chapters: 66, testament: 'Old' },
  { id: 'Jer', name: 'Jeremiah', chapters: 52, testament: 'Old' },
];

export const NEW_TESTAMENT: Book[] = [
  { id: 'Mat', name: 'Matthew', chapters: 28, testament: 'New' },
  { id: 'Mar', name: 'Mark', chapters: 16, testament: 'New' },
  { id: 'Luk', name: 'Luke', chapters: 24, testament: 'New' },
  { id: 'Joh', name: 'John', chapters: 21, testament: 'New' },
  { id: 'Act', name: 'Acts', chapters: 28, testament: 'New' },
  { id: 'Rom', name: 'Romans', chapters: 16, testament: 'New' },
  { id: '1Co', name: '1 Corinthians', chapters: 16, testament: 'New' },
  { id: '2Co', name: '2 Corinthians', chapters: 13, testament: 'New' },
  { id: 'Gal', name: 'Galatians', chapters: 6, testament: 'New' },
  { id: 'Eph', name: 'Ephesians', chapters: 6, testament: 'New' },
  { id: 'Phi', name: 'Philippians', chapters: 4, testament: 'New' },
  { id: 'Col', name: 'Colossians', chapters: 4, testament: 'New' },
  { id: 'Rev', name: 'Revelation', chapters: 22, testament: 'New' },
];

export const ALL_BOOKS = [...OLD_TESTAMENT, ...NEW_TESTAMENT];
