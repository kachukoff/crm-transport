import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  toggleTheme as toggleThemeAction,
  setTheme as setThemeAction,
} from '../store/themeSlice';

export function useTheme() {
  const theme = useSelector((state) => state.theme.value);
  const dispatch = useDispatch();

  useEffect(() => {
    document.documentElement.classList.toggle('theme-dark', theme === 'dark');

    try {
      localStorage.setItem('theme', theme);
    } catch {
      return;
    }
  }, [theme]);

  return {
    theme,
    toggleTheme: () => dispatch(toggleThemeAction()),
    setTheme: (value) => dispatch(setThemeAction(value)),
  };
}