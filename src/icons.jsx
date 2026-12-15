import React from 'react';

const shapes = {
  Archive: <><rect x="3" y="4" width="18" height="4" rx="1"/><path d="M5 8v12h14V8M10 12h4"/></>,
  Box: <><path d="m12 2 9 5-9 5-9-5 9-5ZM3 7v10l9 5 9-5V7M12 12v10"/></>,
  Check: <path d="m4 12 5 5L20 6"/>,
  ChevronLeft: <path d="m15 18-6-6 6-6"/>,
  ChevronRight: <path d="m9 18 6-6-6-6"/>,
  CircleHelp: <><circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 0 1 5 0c0 2-2.5 2-2.5 4"/><path d="M12 17h.01"/></>,
  File: <><path d="M5 2h9l5 5v15H5zM14 2v5h5"/></>,
  FileCode2: <><path d="M5 2h9l5 5v15H5zM14 2v5h5M10 12l-2 2 2 2m4-4 2 2-2 2"/></>,
  Focus: <><path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/><circle cx="12" cy="12" r="3"/></>,
  FolderOpen: <path d="M3 6h7l2 2h9v3H6l-3 9z"/>,
  Grid3X3: <><rect x="3" y="3" width="18" height="18" rx="1"/><path d="M9 3v18m6-18v18M3 9h18M3 15h18"/></>,
  ImageIcon: <><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8" cy="8" r="1.5"/><path d="m3 17 5-5 4 4 3-3 6 6"/></>,
  Layers3: <><path d="m12 2 9 5-9 5-9-5 9-5Zm-9 10 9 5 9-5M3 17l9 5 9-5"/></>,
  LoaderCircle: <path d="M12 3a9 9 0 1 0 9 9"/>,
  Menu: <path d="M3 6h18M3 12h18M3 18h18"/>,
  Music: <><path d="M9 17V5l12-2v12M9 9l12-2"/><ellipse cx="6" cy="17.5" rx="3" ry="2.5"/><ellipse cx="18" cy="15.5" rx="3" ry="2.5"/></>,
  Package: <><path d="m12 2 9 5-9 5-9-5 9-5ZM3 7v10l9 5 9-5V7M12 12v10M8 4l9 5"/></>,
  Pause: <><path d="M8 5v14M16 5v14"/></>,
  Play: <path d="m8 5 11 7-11 7z"/>,
  RefreshCw: <><path d="M20 7V3l-3 3a8 8 0 0 0-13 4M4 17v4l3-3a8 8 0 0 0 13-4"/><path d="M20 3v5h-5M4 21v-5h5"/></>,
  RotateCcw: <><path d="M4 11a8 8 0 1 1 2 6M4 4v7h7"/></>,
  ScanFace: <><path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/><path d="M9 10h.01M15 10h.01M9 15c2 2 4 2 6 0"/></>,
  Search: <><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></>,
  SlidersHorizontal: <><path d="M3 6h7m4 0h7M3 12h3m4 0h11M3 18h11m4 0h3"/><circle cx="12" cy="6" r="2"/><circle cx="8" cy="12" r="2"/><circle cx="16" cy="18" r="2"/></>,
  Sparkles: <><path d="m12 2 2 6 6 2-6 2-2 6-2-6-6-2 6-2zM19 17l1 2 2 1-2 1-1 2-1-2-2-1 2-1z"/></>,
  X: <path d="M5 5 19 19M19 5 5 19"/>,
};

function Icon({ name, size = 24, strokeWidth = 2, className = '', ...props }) {
  return <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true" {...props}>{shapes[name]}</svg>;
}

function make(name) { return props => <Icon name={name} {...props} />; }
export const Archive = make('Archive');
export const Box = make('Box');
export const Check = make('Check');
export const ChevronLeft = make('ChevronLeft');
export const ChevronRight = make('ChevronRight');
export const CircleHelp = make('CircleHelp');
export const File = make('File');
export const FileCode2 = make('FileCode2');
export const Focus = make('Focus');
export const FolderOpen = make('FolderOpen');
export const Grid3X3 = make('Grid3X3');
export const ImageIcon = make('ImageIcon');
export const Layers3 = make('Layers3');
export const LoaderCircle = make('LoaderCircle');
export const Menu = make('Menu');
export const Music = make('Music');
export const Package = make('Package');
export const Pause = make('Pause');
export const Play = make('Play');
export const RefreshCw = make('RefreshCw');
export const RotateCcw = make('RotateCcw');
export const ScanFace = make('ScanFace');
export const Search = make('Search');
export const SlidersHorizontal = make('SlidersHorizontal');
export const Sparkles = make('Sparkles');
export const X = make('X');
