// Light or dark look. Until the user picks one with the header button, the app follows the phone.
export type Theme = 'light' | 'dark';

const KEY = 'librarie.theme';
const media = () => window.matchMedia('(prefers-color-scheme: dark)');

function saved(): Theme | null {
  const value = localStorage.getItem(KEY);
  return value === 'light' || value === 'dark' ? value : null;
}

const apply = (theme: Theme) => {
  document.documentElement.dataset.theme = theme;
};

class ThemeStore {
  current = $state<Theme>(saved() ?? (media().matches ? 'dark' : 'light'));

  /** Applies the theme and follows the phone's setting while the user has not chosen. */
  start(): void {
    apply(this.current);
    media().addEventListener('change', (event) => {
      if (saved()) return;
      this.current = event.matches ? 'dark' : 'light';
      apply(this.current);
    });
  }

  toggle(): void {
    this.current = this.current === 'dark' ? 'light' : 'dark';
    localStorage.setItem(KEY, this.current);
    apply(this.current);
  }
}

export const theme = new ThemeStore();
