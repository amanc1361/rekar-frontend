'use client';

import { Moon, Sun } from 'lucide-react';
import { SHELL_COPY } from '@/constants/app';
import { Toggle } from '@/components/ui';
import { useTheme } from './ThemeProvider';

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();

  return (
    <Toggle
      ariaLabel={theme === 'light' ? SHELL_COPY.darkMode : SHELL_COPY.lightMode}
      onPressedChange={toggleTheme}
      pressed={theme === 'dark'}
    >
      {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
    </Toggle>
  );
}
