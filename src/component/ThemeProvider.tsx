"use client";

import { createContext, useContext, useSyncExternalStore, type ReactNode } from "react";

type Theme = "light" | "dark";
const themeKey = "anhs-console-theme";
const changeEvent = "anhs-theme-change";
const darkPreference = "(prefers-color-scheme: dark)";
let sessionTheme: Theme | undefined;

function getTheme(): Theme {
    if (sessionTheme) return sessionTheme;
    try {
        const saved = window.localStorage.getItem(themeKey);
        if (saved === "light" || saved === "dark") return saved;
    } catch {
        // The system preference still works when storage is unavailable.
    }
    return window.matchMedia(darkPreference).matches ? "dark" : "light";
}

function subscribe(onChange: () => void) {
    const preference = window.matchMedia(darkPreference);
    preference.addEventListener("change", onChange);
    window.addEventListener("storage", onChange);
    window.addEventListener(changeEvent, onChange);
    return () => {
        preference.removeEventListener("change", onChange);
        window.removeEventListener("storage", onChange);
        window.removeEventListener(changeEvent, onChange);
    };
}

function toggleTheme() {
    const next = getTheme() === "dark" ? "light" : "dark";
    try {
        window.localStorage.setItem(themeKey, next);
        sessionTheme = undefined;
    } catch {
        sessionTheme = next;
    }
    window.dispatchEvent(new Event(changeEvent));
}

const ThemeContext = createContext<Theme>("light");

function serverTheme(): Theme {
    return "light";
}

export function ThemeProvider({ children }: { children: ReactNode }) {
    const theme = useSyncExternalStore(subscribe, getTheme, serverTheme);
    return (
        <ThemeContext.Provider value={theme}>
            <div className="app-shell flex min-h-dvh flex-col" data-theme={theme}>{children}</div>
        </ThemeContext.Provider>
    );
}

export function useTheme() {
    return { dark: useContext(ThemeContext) === "dark", toggleTheme };
}
