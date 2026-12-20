import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';

describe('spreadsheet loading behavior', () => {
  beforeEach(() => {
    vi.stubGlobal('requestAnimationFrame', vi.fn(() => 1));
    vi.stubGlobal('cancelAnimationFrame', vi.fn());
    const values = new Map<string, string>();
    vi.stubGlobal('localStorage', { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => { values.set(key, value); }, removeItem: (key: string) => { values.delete(key); } } as unknown as Storage);
  });
  afterEach(() => vi.restoreAllMocks());

  it('starts empty without opening a dialog or offering drag and drop', () => {
    const fileInputClick = vi.spyOn(HTMLInputElement.prototype, 'click');
    render(<App />);

    expect(screen.getByRole('button', { name: 'Upload XLSX' })).toBeInTheDocument();
    expect(screen.queryByText(/drop an xlsx/i)).not.toBeInTheDocument();
    expect(fileInputClick).not.toHaveBeenCalled();
  });

  it('opens the native file chooser only after an explicit upload click', () => {
    const fileInputClick = vi.spyOn(HTMLInputElement.prototype, 'click');
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: 'Upload XLSX' }));
    expect(fileInputClick).toHaveBeenCalledTimes(1);
  });
});
