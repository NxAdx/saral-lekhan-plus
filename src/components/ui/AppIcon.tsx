import React from 'react';
import { Svg, Path, Circle, Rect } from 'react-native-svg';

export type AppIconName =
  | 'arrowLeft'
  | 'arrowUp'
  | 'chevronRight'
  | 'plus'
  | 'minus'
  | 'close'
  | 'check'
  | 'search'
  | 'trash'
  | 'settings'
  | 'importFile'
  | 'download'
  | 'upload'
  | 'pin'
  | 'export'
  | 'print'
  | 'markdown'
  | 'webShare'
  | 'wifi'
  | 'bug'
  | 'info'
  | 'infoCircle'
  | 'alertCircle'
  | 'sparkles'
  | 'undo'
  | 'redo'
  | 'link'
  | 'image'
  | 'table'
  | 'checkbox'
  | 'volume'
  | 'pauseBars'
  | 'globe'
  | 'clock'
  | 'lock'
  | 'refresh'
  | 'copy';

interface AppIconProps {
  name: AppIconName;
  size?: number;
  color: string;
  strokeWidth?: number;
  filled?: boolean;
}

/**
 * Unified 24x24 Tabler-style vector icon component enforcing a single consistent stroke weight.
 */
export function AppIcon({
  name,
  size = 20,
  color,
  strokeWidth = 2,
  filled = false,
}: AppIconProps) {
  const fillColor = filled ? color : 'none';

  switch (name) {
    case 'arrowLeft':
      return (
        <Svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
          <Path d="M5 12l14 0" />
          <Path d="M5 12l6 6" />
          <Path d="M5 12l6 -6" />
        </Svg>
      );
    case 'arrowUp':
      return (
        <Svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
          <Path d="M12 19V5" />
          <Path d="M5 12l7 -7l7 7" />
        </Svg>
      );
    case 'chevronRight':
      return (
        <Svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
          <Path d="M9 6l6 6l-6 6" />
        </Svg>
      );
    case 'plus':
      return (
        <Svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
          <Path d="M12 5l0 14" />
          <Path d="M5 12l14 0" />
        </Svg>
      );
    case 'minus':
      return (
        <Svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
          <Path d="M5 12h14" />
        </Svg>
      );
    case 'close':
      return (
        <Svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
          <Path d="M18 6l-12 12" />
          <Path d="M6 6l12 12" />
        </Svg>
      );
    case 'check':
      return (
        <Svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
          <Path d="M5 12l5 5l10 -10" />
        </Svg>
      );
    case 'search':
      return (
        <Svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
          <Circle cx="10" cy="10" r="7" />
          <Path d="M21 21l-6 -6" />
        </Svg>
      );
    case 'trash':
      return (
        <Svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
          <Path d="M4 7l16 0" />
          <Path d="M10 11l0 6" />
          <Path d="M14 11l0 6" />
          <Path d="M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2 -2l1 -12" />
          <Path d="M9 7v-3a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v3" />
        </Svg>
      );
    case 'settings':
      return (
        <Svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
          <Path d="M10.325 4.317c.426 -1.756 2.924 -1.756 3.35 0a1.724 1.724 0 0 0 2.573 1.066c1.543 -.94 3.31 .826 2.37 2.37a1.724 1.724 0 0 0 1.065 2.572c1.756 .426 1.756 2.924 0 3.35a1.724 1.724 0 0 0 -1.066 2.573c.94 1.543 -.826 3.31 -2.37 2.37a1.724 1.724 0 0 0 -2.572 1.065c-.426 1.756 -2.924 1.756 -3.35 0a1.724 1.724 0 0 0 -2.573 -1.066c-1.543 .94 -3.31 -.826 -2.37 -2.37a1.724 1.724 0 0 0 -1.065 -2.572c-1.756 -.426 -1.756 -2.924 0 -3.35a1.724 1.724 0 0 0 1.066 -2.573c-.94 -1.543 .826 -3.31 2.37 -2.37a1.724 1.724 0 0 0 2.572 -1.065z" />
          <Circle cx="12" cy="12" r="3" />
        </Svg>
      );
    case 'importFile':
      return (
        <Svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
          <Path d="M14 3v4a1 1 0 0 0 1 1h4" />
          <Path d="M5 12v-7a2 2 0 0 1 2 -2h7l5 5v4" />
          <Path d="M7 16.5l3 3l3 -3" />
          <Path d="M10 20.2V12" />
          <Path d="M20 18v1a2 2 0 0 1 -2 2h-1" />
        </Svg>
      );
    case 'download':
      return (
        <Svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
          <Path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2 -2v-2" />
          <Path d="M7 11l5 5l5 -5" />
          <Path d="M12 4l0 12" />
        </Svg>
      );
    case 'upload':
      return (
        <Svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
          <Path d="M4 12v6a2 2 0 0 0 2 2h12a2 2 0 0 0 2 -2v-6" />
          <Path d="M16 6l-4 -4l-4 4" />
          <Path d="M12 2v13" />
        </Svg>
      );
    case 'pin':
      return (
        <Svg viewBox="0 0 24 24" width={size} height={size} fill={fillColor} stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
          <Path d="M15 4.5l-4 4l-4 1.5l-1.5 1.5l7 7l1.5 -1.5l1.5 -4l4 -4" />
          <Path d="M9 15l-4.5 4.5" />
          <Path d="M14.5 4l5.5 5.5" />
        </Svg>
      );
    case 'export':
      return (
        <Svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
          <Path d="M14 3v4a1 1 0 0 0 1 1h4" />
          <Path d="M11.5 21h-4.5a2 2 0 0 1 -2 -2v-14a2 2 0 0 1 2 -2h7l5 5v5m-5 6h7m-3 -3l3 3l-3 3" />
        </Svg>
      );
    case 'print':
      return (
        <Svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
          <Path d="M17 17h2a2 2 0 0 0 2 -2v-4a2 2 0 0 0 -2 -2h-14a2 2 0 0 0 -2 2v4a2 2 0 0 0 2 2h2" />
          <Path d="M17 9v-4a2 2 0 0 0 -2 -2h-6a2 2 0 0 0 -2 2v4" />
          <Rect x="7" y="13" width="10" height="8" rx="2" />
        </Svg>
      );
    case 'markdown':
      return (
        <Svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
          <Path d="M14 3v4a1 1 0 0 0 1 1h4" />
          <Path d="M17 21h-10a2 2 0 0 1 -2 -2v-14a2 2 0 0 1 2 -2h7l5 5v11a2 2 0 0 1 -2 2z" />
          <Path d="M10 12l4 4m0 -4l-4 4" />
        </Svg>
      );
    case 'webShare':
      return (
        <Svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
          <Path d="M20 16V5a2 2 0 0 0 -2 -2H6a2 2 0 0 0 -2 2v11" />
          <Path d="M2 20h20" />
          <Path d="M12 12v.01" />
          <Path d="M8.5 9.5a5 5 0 0 1 7 0" />
        </Svg>
      );
    case 'wifi':
      return (
        <Svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
          <Path d="M12 18l.01 0" />
          <Path d="M9.172 15.172a4 4 0 0 1 5.656 0" />
          <Path d="M6.343 12.343a8 8 0 0 1 11.314 0" />
          <Path d="M3.515 9.515c4.686 -4.687 12.284 -4.687 16.97 0" />
        </Svg>
      );
    case 'bug':
      return (
        <Svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
          <Path d="M9 9v-1a3 3 0 0 1 6 0v1" />
          <Path d="M8 9h8a6 6 0 0 1 1 3v3a5 5 0 0 1 -10 0v-3a6 6 0 0 1 1 -3" />
          <Path d="M3 13l4 0" />
          <Path d="M17 13l4 0" />
          <Path d="M12 20l0 -6" />
          <Path d="M4 19l3.35 -2" />
          <Path d="M20 19l-3.35 -2" />
          <Path d="M4 7l3.75 2.4" />
          <Path d="M20 7l-3.75 2.4" />
        </Svg>
      );
    case 'info':
      return (
        <Svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
          <Circle cx="12" cy="12" r="9" />
          <Path d="M12 9v4" />
          <Path d="M12 16v.01" />
        </Svg>
      );
    case 'infoCircle':
      return (
        <Svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
          <Circle cx="12" cy="12" r="9" />
          <Path d="M12 16v-4" />
          <Path d="M12 8h.01" />
        </Svg>
      );
    case 'alertCircle':
      return (
        <Svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
          <Circle cx="12" cy="12" r="9" />
          <Path d="M12 8v4" />
          <Path d="M12 16h.01" />
        </Svg>
      );
    case 'sparkles':
      return (
        <Svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
          <Path d="M16 18a2 2 0 0 1 2 2a2 2 0 0 1 2 -2a2 2 0 0 1 -2 -2a2 2 0 0 1 -2 2zm0 -12a2 2 0 0 1 2 2a2 2 0 0 1 2 -2a2 2 0 0 1 -2 -2a2 2 0 0 1 -2 2zm-7 12a6 6 0 0 1 6 -6a6 6 0 0 1 -6 -6a6 6 0 0 1 -6 6a6 6 0 0 1 6 6z" />
        </Svg>
      );
    case 'undo':
      return (
        <Svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
          <Path d="M9 14l-4 -4l4 -4" />
          <Path d="M5 10h11a4 4 0 1 1 0 8h-1" />
        </Svg>
      );
    case 'redo':
      return (
        <Svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
          <Path d="M15 14l4 -4l-4 -4" />
          <Path d="M19 10h-11a4 4 0 1 0 0 8h1" />
        </Svg>
      );
    case 'link':
      return (
        <Svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
          <Path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
          <Path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
        </Svg>
      );
    case 'image':
      return (
        <Svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
          <Rect x="3" y="3" width="18" height="18" rx="2" />
          <Circle cx="8.5" cy="8.5" r="1.5" />
          <Path d="M21 15l-5 -5L5 21" />
        </Svg>
      );
    case 'table':
      return (
        <Svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
          <Rect x="3" y="3" width="18" height="18" rx="2" />
          <Path d="M3 9h18M3 15h18M9 3v18M15 3v18" />
        </Svg>
      );
    case 'checkbox':
      return (
        <Svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
          <Rect x="4" y="4" width="16" height="16" rx="3" />
          <Path d="M8 12l3 3l5 -6" />
        </Svg>
      );
    case 'volume':
      return (
        <Svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
          <Path d="M15 8a5 5 0 0 1 0 8" />
          <Path d="M17.7 5a9 9 0 0 1 0 14" />
          <Path d="M6 15h-2a1 1 0 0 1 -1 -1v-4a1 1 0 0 1 1 -1h2l3.5 -4.5a.8 .8 0 0 1 1.5 .5v14a.8 .8 0 0 1 -1.5 .5l-3.5 -4.5" />
        </Svg>
      );
    case 'pauseBars':
      return (
        <Svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
          <Rect x="6" y="4" width="4" height="16" rx="1" />
          <Rect x="14" y="4" width="4" height="16" rx="1" />
        </Svg>
      );
    case 'globe':
      return (
        <Svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
          <Circle cx="12" cy="12" r="9" />
          <Path d="M3.6 9h16.8" />
          <Path d="M3.6 15h16.8" />
          <Path d="M11.5 3a17 17 0 0 0 0 18" />
          <Path d="M12.5 3a17 17 0 0 1 0 18" />
        </Svg>
      );
    case 'clock':
      return (
        <Svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
          <Circle cx="12" cy="12" r="9" />
          <Path d="M12 7v5l3 3" />
        </Svg>
      );
    case 'lock':
      return (
        <Svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
          <Rect x="3" y="11" width="18" height="11" rx="2" />
          <Path d="M7 11V7a5 5 0 0 1 10 0v4" />
        </Svg>
      );
    case 'refresh':
      return (
        <Svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
          <Path d="M20 11a8.1 8.1 0 0 0 -15.5 -2m-.5 -5v5h5" />
          <Path d="M4 13a8.1 8.1 0 0 0 15.5 2m.5 5v-5h-5" />
        </Svg>
      );
    case 'copy':
      return (
        <Svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
          <Path d="M8 8m0 2a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v8a2 2 0 0 1 -2 2h-8a2 2 0 0 1 -2 -2z" />
          <Path d="M16 8v-2a2 2 0 0 0 -2 -2h-8a2 2 0 0 0 -2 2v8a2 2 0 0 0 2 2h2" />
        </Svg>
      );
  }
}
