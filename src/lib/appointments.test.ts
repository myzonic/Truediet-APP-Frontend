import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiFetch } from './api-client';
import { clearAppointment, loadAppointment, saveAppointment } from './appointments';

jest.mock('./api-client', () => ({ apiFetch: jest.fn() }));

const mockedApiFetch = jest.mocked(apiFetch);
const storage = AsyncStorage as typeof AsyncStorage & { __reset: () => void };

describe('user-scoped appointment persistence', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    storage.__reset();
  });

  it('never falls back to another account appointment when the server is unavailable', async () => {
    await storage.setItem('truediet.activeAppointment.user-b', JSON.stringify({
      slot: 'tomorrow', visitType: 'video', savedAt: 'now',
    }));
    mockedApiFetch.mockRejectedValueOnce(new Error('offline'));

    await expect(loadAppointment('user-a')).resolves.toBeNull();
    expect(storage.getItem).toHaveBeenCalledWith('truediet.activeAppointment.user-a');
  });

  it('stores and loads an appointment under the authenticated user id', async () => {
    mockedApiFetch.mockResolvedValueOnce({ appointment: { id: 'apt-1', status: 'booked' } });
    const saved = await saveAppointment({ slot: '2027-01-01T10:00:00Z', visitType: 'phone' }, 'user-a');

    expect(saved.id).toBe('apt-1');
    expect(storage.setItem).toHaveBeenCalledWith(
      'truediet.activeAppointment.user-a',
      expect.stringContaining('2027-01-01T10:00:00Z'),
    );
    mockedApiFetch.mockRejectedValueOnce(new Error('offline'));
    await expect(loadAppointment('user-a')).resolves.toMatchObject({ id: 'apt-1', visitType: 'phone' });
  });

  it('does not retain a guest appointment after account logout cleanup', async () => {
    await storage.setItem('truediet.activeAppointment.user-a', JSON.stringify({
      slot: 'tomorrow', visitType: 'video', savedAt: 'now',
    }));
    await clearAppointment('user-a');
    mockedApiFetch.mockRejectedValueOnce(new Error('offline'));

    await expect(loadAppointment('user-a')).resolves.toBeNull();
  });
});
