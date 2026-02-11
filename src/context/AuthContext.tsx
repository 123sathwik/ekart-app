import React, { createContext, useContext, useEffect, useState } from "react";
import { onAuthStateChanged, signInAnonymously, User } from "firebase/auth";
import { auth } from "../firebase/auth";
import { registerForPushNotificationsAsync } from "../notifications/registerPush";

export const AuthContext = createContext<{ user: User | null; loading: boolean }>({
    user: null,
    loading: true,
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const unsub = onAuthStateChanged(auth, async (u) => {
            if (!u) {
                try {
                    const cred = await signInAnonymously(auth);
                    setUser(cred.user);
                    console.log("Anonymous auth success", cred.user.uid);
                    registerForPushNotificationsAsync(cred.user.uid);
                } catch (error) {
                    console.error("Anonymous auth failed", error);
                }
            } else {
                setUser(u);
                registerForPushNotificationsAsync(u.uid);
            }
            setLoading(false);
        });

        return unsub;
    }, []);

    return (
        <AuthContext.Provider value={{ user, loading }}>
            {children}
        </AuthContext.Provider>
    );
}

// Ensure useAuth is exported for compatibility
export const useAuth = () => useContext(AuthContext);
