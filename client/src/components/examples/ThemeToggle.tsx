import { ThemeProvider } from 'next-themes';
import ThemeToggle from '../ThemeToggle';

export default function ThemeToggleExample() {
  return (
    <ThemeProvider attribute="class" defaultTheme="dark">
      <div className="p-4 flex items-center gap-4">
        <span className="text-sm">Theme Toggle:</span>
        <ThemeToggle />
      </div>
    </ThemeProvider>
  );
}