import { describe, expect, it } from 'vitest';
import { createBackup, parseBackup } from './backup';
import { recalculateRows } from './calculations';
describe('backup service', () => { const dataset = { config: { currency: '$' }, rows: recalculateRows([{ date: '2026-01-05', withdraw: 0, deposit: 100, rate: .01 }]) }; it('round trips user inputs and recalculates derived values', () => { const restored = parseBackup(createBackup(dataset)); expect(restored.rows[0].balance).toBe(101); }); it('rejects malformed backups', () => { expect(() => parseBackup('{"version":1,"rows":[]}')).toThrow('Invalid backup'); }); });
