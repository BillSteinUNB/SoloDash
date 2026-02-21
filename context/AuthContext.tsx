import * as AuthSession from "expo-auth-session";
import * as SecureStore from "expo-secure-store";
import * as WebBrowser from "expo-web-browser";
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

import { apiFetch } from "@/lib/api";

type AuthContextValue = {
  token: string | null;
  isLoading: boolean;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const TOKEN_KEY = "businessdash_token";

WebBrowser.maybeCompleteAuthSession();

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const bootstrap = async () => {
      const existingToken = await SecureStore.getItemAsync(TOKEN_KEY);
      setToken(existingToken);
      setIsLoading(false);
    };

    void bootstrap();
  }, []);

  const signIn = useCallback(async () => {
    const redirectUri = AuthSession.makeRedirectUri({ scheme: "businessdash" });
    const { url } = await apiFetch<{ url: string }>(
      `/api/auth/url?redirectUri=${encodeURIComponent(redirectUri)}`
    );

    const result = await WebBrowser.openAuthSessionAsync(url, redirectUri);

    if (result.type !== "success" || !result.url) {
      throw new Error("Notion sign-in was cancelled or did not return a code.");
    }

    const callbackUrl = new URL(result.url);
    const code = callbackUrl.searchParams.get("code");
    if (!code) {
      throw new Error("Notion did not return an authorization code.");
    }

    const callbackResponse = await apiFetch<{ accessToken: string }>("/api/auth/callback", {
      method: "POST",
      body: JSON.stringify({ code, redirectUri })
    });

    await SecureStore.setItemAsync(TOKEN_KEY, callbackResponse.accessToken);
    setToken(callbackResponse.accessToken);
  }, []);

  const signOut = useCallback(async () => {
    await SecureStore.deleteItemAsync(TOKEN_KEY);
    setToken(null);
  }, []);

  const value = useMemo(
    () => ({
      token,
      isLoading,
      signIn,
      signOut
    }),
    [token, isLoading, signIn, signOut]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
}
