"use client";
// Port of the original AccountProvider ($s / useAccount ec).
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { signOutCustomer, watchCustomer, type Customer } from "@/lib/mock-backend";

interface AccountValue {
  user: Customer | null;
  ready: boolean;
  signOut: () => Promise<void>;
  setUser: (u: Customer | null) => void;
}

const AccountContext = createContext<AccountValue | null>(null);

export function AccountProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<Customer | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(
    () =>
      watchCustomer((c) => {
        setUser(c);
        setReady(true);
      }),
    [],
  );

  const signOut = useCallback(async () => {
    await signOutCustomer();
    setUser(null);
  }, []);

  const value = useMemo(() => ({ user, ready, signOut, setUser }), [user, ready, signOut]);
  return <AccountContext.Provider value={value}>{children}</AccountContext.Provider>;
}

export function useAccount() {
  const ctx = useContext(AccountContext);
  if (!ctx) throw new Error("useAccount must be used inside <AccountProvider>");
  return ctx;
}
