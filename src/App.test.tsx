import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
describe('application setup', () => { beforeEach(() => { vi.stubGlobal('requestAnimationFrame', vi.fn(() => 1)); vi.stubGlobal('cancelAnimationFrame', vi.fn()); vi.stubGlobal('indexedDB', undefined); }); it('starts with an explicit built-in table setup and no file importer', () => { render(<App />); expect(screen.getByRole('button', { name: 'Create table' })).toBeInTheDocument(); expect(screen.queryByText(/Upload XLSX/i)).not.toBeInTheDocument(); expect(screen.getByText('Financial Table')).toBeInTheDocument(); }); });
