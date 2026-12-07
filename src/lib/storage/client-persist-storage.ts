import { createJSONStorage, type StateStorage } from "zustand/middleware";

const serverStorage: StateStorage = {
  getItem: () => null,
  setItem: () => undefined,
  removeItem: () => undefined,
};

const clientPersistStorage = createJSONStorage(() =>
  typeof window !== "undefined" ? localStorage : serverStorage
);

export { clientPersistStorage };
