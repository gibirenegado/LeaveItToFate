import {createContext, useContext} from 'react';

export const ToolFullscreenContext = createContext(false);

export function useToolFullscreen(): boolean {
  return useContext(ToolFullscreenContext);
}
