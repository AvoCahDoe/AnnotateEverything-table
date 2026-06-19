import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import {
  createStorageAdapter,
  type StorageAdapter,
  type StorageMode,
} from "@/lib/storage/adapter";

interface StorageContextValue {
  storage: StorageAdapter | null;
  mode: StorageMode | null;
  loading: boolean;
}

const StorageContext = createContext<StorageContextValue>({
  storage: null,
  mode: null,
  loading: true,
});

export function StorageProvider({ children }: { children: ReactNode }) {
  const [storage, setStorage] = useState<StorageAdapter | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    createStorageAdapter()
      .then(setStorage)
      .finally(() => setLoading(false));
  }, []);

  return (
    <StorageContext.Provider
      value={{ storage, mode: storage?.mode ?? null, loading }}
    >
      {children}
    </StorageContext.Provider>
  );
}

export function useStorage() {
  return useContext(StorageContext);
}
