jest.mock('@react-native-async-storage/async-storage', () => {
  const values = new Map();
  return {
    __reset: () => values.clear(),
    getItem: jest.fn(async (key) => values.has(key) ? values.get(key) : null),
    setItem: jest.fn(async (key, value) => { values.set(key, value); }),
    removeItem: jest.fn(async (key) => { values.delete(key); }),
    clear: jest.fn(async () => { values.clear(); }),
  };
});
