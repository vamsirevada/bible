import React, { useState, useEffect, useCallback, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { 
  BookIcon, HomeIcon, SearchIcon, BookmarkIcon, SettingsIcon, 
  ChevronRight, ChevronDown, SunIcon, MoonIcon, ArrowLeft, TypeIcon, SparklesIcon 
} from './components/Icons';
import { ViewType, NavigationState, Settings, Book, Verse, ChapterContent, Bookmark } from './types';
import { OLD_TESTAMENT, NEW_TESTAMENT, ALL_BOOKS, LANGUAGES } from './constants';
import { fetchChapter, searchBible, generateVerseImage } from './services/geminiService';

// --- Shared UI Components ---

const Button = ({ onClick, children, className, variant = 'ghost' }: any) => {
  const baseStyle = "flex items-center justify-center rounded-md transition-colors duration-200";
  const variants = {
    ghost: "hover:bg-notion-hover dark:hover:bg-notion-hoverDark text-notion-text dark:text-notion-textDark",
    primary: "bg-black text-white dark:bg-white dark:text-black shadow-sm",
    outline: "border border-notion-border dark:border-notion-borderDark hover:bg-notion-hover dark:hover:bg-notion-hoverDark"
  };
  return (
    <button onClick={onClick} className={`${baseStyle} ${variants[variant as keyof typeof variants]} ${className}`}>
      {children}
    </button>
  );
};

const Card = ({ children, onClick, className }: any) => (
  <div 
    onClick={onClick}
    className={`
      bg-white dark:bg-notion-bgDark border border-notion-border dark:border-notion-borderDark 
      rounded-lg p-4 cursor-pointer hover:shadow-md transition-all duration-200 
      hover:border-gray-300 dark:hover:border-gray-600 ${className}
    `}
  >
    {children}
  </div>
);

const Loader = () => (
  <div className="flex justify-center items-center p-8">
    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 dark:border-gray-100"></div>
  </div>
);

// --- View Components ---

// 1. Book List View (Home)
const HomeView = ({ onSelectBook }: { onSelectBook: (book: Book) => void }) => {
  return (
    <div className="p-4 sm:p-6 space-y-8 pb-24">
      {/* Old Testament */}
      <section>
        <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-4 px-1">Old Testament</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
          {OLD_TESTAMENT.map((book) => (
            <Card key={book.id} onClick={() => onSelectBook(book)} className="flex items-center space-x-3 group">
              <div className="p-2 bg-gray-100 dark:bg-notion-sidebarDark rounded group-hover:bg-gray-200 dark:group-hover:bg-gray-700 transition-colors">
                <BookIcon className="w-5 h-5 text-gray-600 dark:text-gray-300" />
              </div>
              <span className="font-medium text-sm sm:text-base">{book.name}</span>
            </Card>
          ))}
        </div>
      </section>

      {/* New Testament */}
      <section>
        <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-4 px-1">New Testament</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
          {NEW_TESTAMENT.map((book) => (
            <Card key={book.id} onClick={() => onSelectBook(book)} className="flex items-center space-x-3 group">
              <div className="p-2 bg-gray-100 dark:bg-notion-sidebarDark rounded group-hover:bg-gray-200 dark:group-hover:bg-gray-700 transition-colors">
                <BookIcon className="w-5 h-5 text-gray-600 dark:text-gray-300" />
              </div>
              <span className="font-medium text-sm sm:text-base">{book.name}</span>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
};

// 2. Chapter List View
const ChapterView = ({ book, onSelectChapter }: { book: Book, onSelectChapter: (ch: number) => void }) => {
  const chapters = Array.from({ length: book.chapters }, (_, i) => i + 1);

  return (
    <div className="p-4 sm:p-6 pb-24 max-w-4xl mx-auto">
      <div className="flex items-center space-x-3 mb-8">
        <div className="h-16 w-16 bg-gray-100 dark:bg-notion-sidebarDark rounded-xl flex items-center justify-center text-2xl">
          📖
        </div>
        <div>
          <h1 className="text-3xl font-bold font-serif">{book.name}</h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">{book.chapters} Chapters • {book.testament} Testament</p>
        </div>
      </div>

      <div className="grid grid-cols-5 sm:grid-cols-8 md:grid-cols-10 gap-3">
        {chapters.map((ch) => (
          <button
            key={ch}
            onClick={() => onSelectChapter(ch)}
            className="aspect-square flex items-center justify-center rounded-lg border border-notion-border dark:border-notion-borderDark hover:bg-gray-100 dark:hover:bg-notion-hoverDark transition-colors text-lg font-medium"
          >
            {ch}
          </button>
        ))}
      </div>
    </div>
  );
};

// 3. Reader View (The main content)
const ReaderView = ({ 
  book, 
  chapter, 
  settings, 
  onToggleBookmark,
  bookmarks,
  onNavigate
}: { 
  book: Book, 
  chapter: number, 
  settings: Settings,
  onToggleBookmark: (verse: Verse, book: Book, ch: number) => void,
  bookmarks: Bookmark[],
  onNavigate: (direction: 'next' | 'prev') => void
}) => {
  const [content, setContent] = useState<ChapterContent | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Image Generation State
  const [activeImageVerse, setActiveImageVerse] = useState<Verse | null>(null);
  const [generatedImageUrl, setGeneratedImageUrl] = useState<string | null>(null);
  const [imageLoading, setImageLoading] = useState(false);

  // Swipe State
  const [touchStart, setTouchStart] = useState<{ x: number, y: number } | null>(null);
  const [touchEnd, setTouchEnd] = useState<{ x: number, y: number } | null>(null);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setError(null);
    
    fetchChapter(book.name, chapter, settings.language)
      .then(data => {
        if (mounted) {
          setContent(data);
          setLoading(false);
        }
      })
      .catch(err => {
        if (mounted) {
          setError("Failed to load scripture. Please try again.");
          setLoading(false);
        }
      });

    return () => { mounted = false; };
  }, [book.name, chapter, settings.language]);

  const isBookmarked = (verseNum: number) => {
    return bookmarks.some(b => b.bookId === book.id && b.chapter === chapter && b.verse === verseNum);
  };

  const handleVerseClick = async (verse: Verse) => {
    setActiveImageVerse(verse);
    setGeneratedImageUrl(null);
    setImageLoading(true);
    
    try {
      // Small delay to allow modal to open
      await new Promise(r => setTimeout(r, 100));
      const imageUrl = await generateVerseImage(verse.text);
      setGeneratedImageUrl(imageUrl);
    } catch (e) {
      console.error(e);
      // Keep active verse open to show error or allow retry, handled in UI by checking loading/url
    } finally {
      setImageLoading(false);
    }
  };

  const onTouchStart = (e: React.TouchEvent) => {
    setTouchEnd(null);
    setTouchStart({ x: e.targetTouches[0].clientX, y: e.targetTouches[0].clientY });
  };

  const onTouchMove = (e: React.TouchEvent) => {
    setTouchEnd({ x: e.targetTouches[0].clientX, y: e.targetTouches[0].clientY });
  };

  const onTouchEnd = () => {
    if (!touchStart || !touchEnd) return;
    const distanceX = touchStart.x - touchEnd.x;
    const distanceY = touchStart.y - touchEnd.y;
    const isHorizontal = Math.abs(distanceX) > Math.abs(distanceY);

    // Threshold of 50px for swipe
    if (isHorizontal && Math.abs(distanceX) > 50) {
      if (distanceX > 0) {
        onNavigate('next');
      } else {
        onNavigate('prev');
      }
    }
  };

  const fontSizeClasses = {
    1: 'text-base',
    2: 'text-lg',
    3: 'text-xl leading-relaxed'
  };

  if (loading) return <Loader />;
  if (error) return <div className="p-8 text-center text-red-500">{error}</div>;

  return (
    <>
      <div 
        className={`max-w-3xl mx-auto p-4 sm:p-8 pb-32 font-serif ${fontSizeClasses[settings.fontSize as 1|2|3]} min-h-[60vh]`}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
      >
         <div className="mb-8 pb-4 border-b border-gray-200 dark:border-gray-800">
           <h1 className="text-4xl font-bold mb-2">{book.name} {chapter}</h1>
           <span className="inline-block px-2 py-1 bg-gray-100 dark:bg-gray-800 text-xs rounded text-gray-500 uppercase tracking-wide">
             {settings.language}
           </span>
         </div>

         <div className="space-y-1">
           {content?.verses.map((verse) => (
             <div 
               key={verse.number} 
               className="group relative pl-2 hover:bg-gray-50 dark:hover:bg-white/5 rounded transition-colors -ml-2 py-1 cursor-pointer"
               onClick={() => handleVerseClick(verse)}
             >
               {/* Verse Number - Gutter style, hover only */}
               <div className="absolute right-full top-0 h-full flex items-start pt-1.5 pr-2 opacity-0 group-hover:opacity-100 transition-opacity">
                 <span className="text-[10px] text-gray-400 font-sans select-none tabular-nums text-right min-w-[1.5rem]">{verse.number}</span>
               </div>
               
               {/* Verse Text */}
               <span className="leading-relaxed text-gray-800 dark:text-gray-200">{verse.text}</span>
               
               {/* Actions Toolbar - Hover Only, Right Floating */}
               <div className="absolute right-2 -top-3 opacity-0 group-hover:opacity-100 transition-all duration-200 z-10">
                 <div className="flex items-center gap-0.5 bg-white dark:bg-notion-bgDark shadow-lg border border-notion-border dark:border-notion-borderDark rounded-md p-1 transform translate-y-2 group-hover:translate-y-0">
                    <button 
                      onClick={(e) => { e.stopPropagation(); onToggleBookmark(verse, book, chapter); }}
                      className={`p-1.5 rounded hover:bg-notion-hover dark:hover:bg-notion-hoverDark transition-colors ${isBookmarked(verse.number) ? 'text-red-500' : 'text-gray-400'}`}
                      title="Bookmark"
                    >
                      <BookmarkIcon className="w-4 h-4" filled={isBookmarked(verse.number)} />
                    </button>
                    <div className="w-px h-3 bg-gray-200 dark:bg-gray-700 mx-1"></div>
                    <button
                      onClick={(e) => { 
                          e.stopPropagation();
                          handleVerseClick(verse); 
                      }}
                      className="p-1.5 rounded hover:bg-notion-hover dark:hover:bg-notion-hoverDark transition-colors text-indigo-500" 
                      title="Visualize Verse"
                    >
                      <SparklesIcon className="w-4 h-4" />
                    </button>
                 </div>
               </div>
             </div>
           ))}
         </div>
         
         <div className="mt-12 flex justify-between text-sm text-gray-400 border-t border-gray-100 dark:border-gray-800 pt-6">
            <span>Swipe left for next chapter</span>
            <span>Swipe right for previous</span>
         </div>
      </div>

      {/* Image Generation Modal */}
      {activeImageVerse && (
        <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-md flex items-center justify-center p-4" onClick={() => setActiveImageVerse(null)}>
          <div className="bg-white dark:bg-notion-bgDark w-full max-w-lg rounded-2xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]" onClick={e => e.stopPropagation()}>
            <div className="p-4 border-b border-gray-100 dark:border-gray-800 flex justify-between items-center">
              <span className="font-bold text-sm uppercase tracking-wider text-gray-500">
                {book.name} {chapter}:{activeImageVerse.number}
              </span>
              <button onClick={() => setActiveImageVerse(null)} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full">
                ✕
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-6 flex flex-col items-center">
              <p className="font-serif text-lg text-center mb-6 leading-relaxed">
                "{activeImageVerse.text}"
              </p>

              <div className="w-full aspect-square bg-gray-50 dark:bg-black rounded-xl flex items-center justify-center overflow-hidden border border-gray-100 dark:border-gray-800 relative">
                {imageLoading ? (
                  <div className="flex flex-col items-center text-gray-400">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-500 mb-3"></div>
                    <span className="text-sm font-medium animate-pulse">Creating Pixar magic...</span>
                  </div>
                ) : generatedImageUrl ? (
                  <img src={generatedImageUrl} alt="Verse illustration" className="w-full h-full object-cover animate-fade-in" />
                ) : (
                  <div className="text-center p-4">
                    <p className="text-gray-400 mb-2">Could not generate image.</p>
                    <Button onClick={() => handleVerseClick(activeImageVerse)} variant="outline" className="text-xs">Retry</Button>
                  </div>
                )}
                
                {!imageLoading && generatedImageUrl && (
                    <div className="absolute bottom-3 right-3">
                         <span className="bg-black/50 text-white text-[10px] px-2 py-1 rounded backdrop-blur-md">AI Generated</span>
                    </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

// 4. Search View
const SearchView = ({ settings }: { settings: Settings }) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Verse[]>([]);
  const [loading, setLoading] = useState(false);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    const res = await searchBible(query, settings.language);
    setResults(res);
    setLoading(false);
  };

  return (
    <div className="p-4 sm:p-6 max-w-3xl mx-auto pb-24">
      <h1 className="text-2xl font-bold mb-6 flex items-center gap-2">
        <SearchIcon className="w-6 h-6" /> Search
      </h1>
      <form onSubmit={handleSearch} className="mb-8">
        <div className="relative">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search for 'Love', 'David', or 'John 3:16'..."
            className="w-full bg-gray-100 dark:bg-notion-sidebarDark border-none rounded-lg py-3 px-4 pl-12 focus:ring-2 focus:ring-gray-300 dark:focus:ring-gray-600 transition-all text-lg"
          />
          <SearchIcon className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
        </div>
      </form>

      {loading && <Loader />}

      <div className="space-y-4">
        {results.map((r, i) => (
          <Card key={i} className="cursor-default">
            <p className="font-serif text-lg mb-2">{r.text.split('(')[0]}</p>
            <p className="text-xs text-gray-500 font-bold uppercase tracking-wide text-right">
              {r.text.match(/\((.*?)\)/)?.[1] || 'Reference'}
            </p>
          </Card>
        ))}
        {!loading && results.length === 0 && query && (
          <div className="text-center text-gray-500 mt-10">No results found or waiting for search...</div>
        )}
      </div>
    </div>
  );
};

// 5. Bookmarks View
const BookmarksView = ({ bookmarks, onDelete }: { bookmarks: Bookmark[], onDelete: (id: string) => void }) => {
  return (
    <div className="p-4 sm:p-6 max-w-3xl mx-auto pb-24">
      <h1 className="text-2xl font-bold mb-6 flex items-center gap-2">
        <BookmarkIcon className="w-6 h-6" filled /> Saved Verses
      </h1>
      
      {bookmarks.length === 0 ? (
        <div className="text-center text-gray-500 py-10">
          <p>No highlights yet.</p>
          <p className="text-sm mt-2">Tap the bookmark icon next to any verse while reading.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {bookmarks.map(b => (
            <Card key={b.id} className="group relative">
               <p className="font-serif text-lg mb-2">"{b.text}"</p>
               <div className="flex justify-between items-center mt-3 border-t border-gray-100 dark:border-gray-800 pt-3">
                 <span className="text-xs font-bold text-gray-500 uppercase tracking-wide">
                   {ALL_BOOKS.find(book => book.id === b.bookId)?.name} {b.chapter}:{b.verse}
                 </span>
                 <button 
                   onClick={(e) => { e.stopPropagation(); onDelete(b.id); }}
                   className="text-red-400 text-xs hover:text-red-600 px-2 py-1 rounded hover:bg-red-50 dark:hover:bg-red-900/20"
                 >
                   Remove
                 </button>
               </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

// --- Main App Component ---

const App = () => {
  // Navigation Stack State
  // We use a simple stack where the last element is the current view
  const [navStack, setNavStack] = useState<NavigationState[]>([{ view: ViewType.HOME }]);
  
  // Settings State
  const [settings, setSettings] = useState<Settings>(() => {
    const saved = localStorage.getItem('bible-settings');
    return saved ? JSON.parse(saved) : { darkMode: false, fontSize: 2, language: 'English' };
  });

  // Bookmarks State
  const [bookmarks, setBookmarks] = useState<Bookmark[]>(() => {
    const saved = localStorage.getItem('bible-bookmarks');
    return saved ? JSON.parse(saved) : [];
  });

  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  // Persistence Effects
  useEffect(() => {
    localStorage.setItem('bible-settings', JSON.stringify(settings));
    if (settings.darkMode) document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
  }, [settings]);

  useEffect(() => {
    localStorage.setItem('bible-bookmarks', JSON.stringify(bookmarks));
  }, [bookmarks]);

  // Navigation Helpers
  const currentView = navStack[navStack.length - 1];

  const pushView = (state: NavigationState) => {
    setNavStack(prev => [...prev, state]);
  };

  const popView = () => {
    if (navStack.length > 1) {
      setNavStack(prev => prev.slice(0, -1));
    }
  };

  const navigateToRoot = (view: ViewType) => {
    setNavStack([{ view }]);
  };

  const handleBookSelect = (book: Book) => {
    pushView({ view: ViewType.BOOK, bookId: book.id });
  };

  const handleChapterSelect = (chapter: number) => {
    // Ensure we have a bookId from current context
    const currentBookId = currentView.bookId;
    if (currentBookId) {
      pushView({ view: ViewType.CHAPTER, bookId: currentBookId, chapter });
    }
  };

  const handleNavigateChapter = (direction: 'next' | 'prev') => {
    const current = navStack[navStack.length - 1];
    if (current.view !== ViewType.CHAPTER || !current.bookId || !current.chapter) return;

    const bookIndex = ALL_BOOKS.findIndex(b => b.id === current.bookId);
    if (bookIndex === -1) return;

    const book = ALL_BOOKS[bookIndex];
    let nextBookId = book.id;
    let nextChapter = current.chapter;

    if (direction === 'next') {
      if (nextChapter < book.chapters) {
        nextChapter++;
      } else if (bookIndex < ALL_BOOKS.length - 1) {
        // Go to next book, chapter 1
        nextBookId = ALL_BOOKS[bookIndex + 1].id;
        nextChapter = 1;
      } else {
        return; // End of Bible
      }
    } else {
      if (nextChapter > 1) {
        nextChapter--;
      } else if (bookIndex > 0) {
        // Go to previous book, last chapter
        const prevBook = ALL_BOOKS[bookIndex - 1];
        nextBookId = prevBook.id;
        nextChapter = prevBook.chapters;
      } else {
        return; // Start of Bible
      }
    }

    // Update the current view in the stack to effectively "swipe" to the new page
    // without polluting the back history with every single chapter turn
    setNavStack(prev => {
      const newStack = [...prev];
      newStack[newStack.length - 1] = {
        ...newStack[newStack.length - 1],
        bookId: nextBookId,
        chapter: nextChapter
      };
      return newStack;
    });
  };

  const toggleBookmark = (verse: Verse, book: Book, ch: number) => {
    const exists = bookmarks.find(b => b.bookId === book.id && b.chapter === ch && b.verse === verse.number);
    if (exists) {
      setBookmarks(prev => prev.filter(b => b.id !== exists.id));
    } else {
      const newBookmark: Bookmark = {
        id: Date.now().toString(),
        bookId: book.id,
        chapter: ch,
        verse: verse.number,
        text: verse.text,
        timestamp: Date.now()
      };
      setBookmarks(prev => [newBookmark, ...prev]);
    }
  };

  // Render Content based on current view
  const renderContent = () => {
    const view = currentView.view;
    const book = ALL_BOOKS.find(b => b.id === currentView.bookId);

    switch (view) {
      case ViewType.HOME:
        return <HomeView onSelectBook={handleBookSelect} />;
      case ViewType.BOOK:
        return book ? <ChapterView book={book} onSelectChapter={handleChapterSelect} /> : <div />;
      case ViewType.CHAPTER:
        return book && currentView.chapter ? (
          <ReaderView 
            book={book} 
            chapter={currentView.chapter} 
            settings={settings}
            onToggleBookmark={toggleBookmark}
            bookmarks={bookmarks}
            onNavigate={handleNavigateChapter}
          />
        ) : <div />;
      case ViewType.SEARCH:
        return <SearchView settings={settings} />;
      case ViewType.BOOKMARKS:
        return <BookmarksView bookmarks={bookmarks} onDelete={(id) => setBookmarks(p => p.filter(b => b.id !== id))} />;
      default:
        return <HomeView onSelectBook={handleBookSelect} />;
    }
  };

  // Breadcrumbs Logic
  const renderBreadcrumbs = () => {
    return (
      <div className="flex items-center space-x-2 text-sm text-gray-500 overflow-x-auto no-scrollbar whitespace-nowrap">
        {navStack.map((state, index) => {
          const isLast = index === navStack.length - 1;
          let label = '';
          const book = ALL_BOOKS.find(b => b.id === state.bookId);

          if (state.view === ViewType.HOME) label = 'Bible';
          else if (state.view === ViewType.BOOK && book) label = book.name;
          else if (state.view === ViewType.CHAPTER && book) label = `Chapter ${state.chapter}`;
          else if (state.view === ViewType.SEARCH) label = 'Search';
          else if (state.view === ViewType.BOOKMARKS) label = 'Bookmarks';
          
          if (!label) return null;

          return (
            <React.Fragment key={index}>
              {index > 0 && <span className="text-gray-300">/</span>}
              <button 
                onClick={() => setNavStack(prev => prev.slice(0, index + 1))}
                className={`hover:text-black dark:hover:text-white transition-colors ${isLast ? 'text-black dark:text-white font-medium' : ''}`}
              >
                {label}
              </button>
            </React.Fragment>
          );
        })}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-notion-bg dark:bg-notion-bgDark text-notion-text dark:text-notion-textDark flex flex-col font-sans">
      
      {/* Top Bar */}
      <header className="sticky top-0 z-50 bg-white/90 dark:bg-notion-bgDark/90 backdrop-blur-sm border-b border-notion-border dark:border-notion-borderDark px-4 h-14 flex items-center justify-between">
        <div className="flex items-center space-x-3 overflow-hidden">
          {navStack.length > 1 && (
            <button onClick={popView} className="p-1 hover:bg-gray-100 dark:hover:bg-notion-hoverDark rounded">
              <ArrowLeft className="w-5 h-5" />
            </button>
          )}
          {renderBreadcrumbs()}
        </div>
        
        <div className="flex items-center space-x-1">
          <Button onClick={() => setIsSettingsOpen(true)}>
            <SettingsIcon className="w-5 h-5" />
          </Button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 w-full max-w-5xl mx-auto">
        {renderContent()}
      </main>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white dark:bg-notion-bgDark border-t border-notion-border dark:border-notion-borderDark h-16 flex justify-around items-center z-50 pb-safe">
        <button 
          onClick={() => navigateToRoot(ViewType.HOME)}
          className={`flex flex-col items-center space-y-1 w-16 ${currentView.view === ViewType.HOME || currentView.view === ViewType.BOOK || currentView.view === ViewType.CHAPTER ? 'text-black dark:text-white' : 'text-gray-400'}`}
        >
          <HomeIcon className="w-6 h-6" />
          <span className="text-[10px] font-medium">Bible</span>
        </button>
        <button 
          onClick={() => navigateToRoot(ViewType.SEARCH)}
          className={`flex flex-col items-center space-y-1 w-16 ${currentView.view === ViewType.SEARCH ? 'text-black dark:text-white' : 'text-gray-400'}`}
        >
          <SearchIcon className="w-6 h-6" />
          <span className="text-[10px] font-medium">Search</span>
        </button>
        <button 
          onClick={() => navigateToRoot(ViewType.BOOKMARKS)}
          className={`flex flex-col items-center space-y-1 w-16 ${currentView.view === ViewType.BOOKMARKS ? 'text-black dark:text-white' : 'text-gray-400'}`}
        >
          <BookmarkIcon className="w-6 h-6" filled={currentView.view === ViewType.BOOKMARKS} />
          <span className="text-[10px] font-medium">Saved</span>
        </button>
      </nav>

      {/* Settings Modal (Overlay) */}
      {isSettingsOpen && (
        <div className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center">
          <div className="bg-white dark:bg-notion-bgDark w-full sm:w-96 sm:rounded-xl rounded-t-xl p-6 shadow-2xl animate-slide-up">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold">Appearance</h2>
              <button onClick={() => setIsSettingsOpen(false)} className="text-gray-500 hover:text-black dark:hover:text-white">Close</button>
            </div>

            {/* Theme Toggle */}
            <div className="flex items-center justify-between mb-6">
              <span className="font-medium">Theme</span>
              <div className="flex bg-gray-100 dark:bg-notion-sidebarDark p-1 rounded-lg">
                <button 
                  onClick={() => setSettings(s => ({ ...s, darkMode: false }))}
                  className={`p-2 rounded-md transition-all ${!settings.darkMode ? 'bg-white shadow-sm text-black' : 'text-gray-400'}`}
                >
                  <SunIcon className="w-5 h-5" />
                </button>
                <button 
                  onClick={() => setSettings(s => ({ ...s, darkMode: true }))}
                  className={`p-2 rounded-md transition-all ${settings.darkMode ? 'bg-gray-700 shadow-sm text-white' : 'text-gray-400'}`}
                >
                  <MoonIcon className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Font Size */}
            <div className="mb-6">
              <span className="font-medium block mb-3">Font Size</span>
              <div className="flex items-center justify-between bg-gray-100 dark:bg-notion-sidebarDark rounded-lg p-2">
                 <button onClick={() => setSettings(s => ({ ...s, fontSize: 1 }))} className={`p-2 w-full text-center rounded ${settings.fontSize === 1 ? 'bg-white dark:bg-gray-700 shadow-sm' : ''} text-sm`}>Aa</button>
                 <button onClick={() => setSettings(s => ({ ...s, fontSize: 2 }))} className={`p-2 w-full text-center rounded ${settings.fontSize === 2 ? 'bg-white dark:bg-gray-700 shadow-sm' : ''} text-base`}>Aa</button>
                 <button onClick={() => setSettings(s => ({ ...s, fontSize: 3 }))} className={`p-2 w-full text-center rounded ${settings.fontSize === 3 ? 'bg-white dark:bg-gray-700 shadow-sm' : ''} text-lg font-medium`}>Aa</button>
              </div>
            </div>

            {/* Language */}
            <div className="mb-2">
              <span className="font-medium block mb-3">Language</span>
              <div className="grid grid-cols-2 gap-2">
                {LANGUAGES.map(lang => (
                  <button
                    key={lang.code}
                    onClick={() => setSettings(s => ({ ...s, language: lang.code }))}
                    className={`px-3 py-2 text-sm rounded-lg border text-left transition-colors ${settings.language === lang.code ? 'border-black dark:border-white bg-gray-50 dark:bg-white/10' : 'border-gray-200 dark:border-gray-700 hover:border-gray-300'}`}
                  >
                    {lang.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;