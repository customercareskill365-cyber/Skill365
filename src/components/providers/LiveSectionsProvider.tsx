"use client";

import React, { createContext, useContext } from "react";

/** Home-page sections that show nothing right now (e.g. no live sessions yet). */
const EmptySectionsContext = createContext<string[]>([]);

export function LiveSectionsProvider({
  emptySections,
  children,
}: {
  emptySections: string[];
  children: React.ReactNode;
}) {
  return <EmptySectionsContext.Provider value={emptySections}>{children}</EmptySectionsContext.Provider>;
}

/**
 * Says whether a menu link still goes somewhere. A link to a home-page section
 * that is hidden because it is empty ("/#webinars" with no live sessions) is dead,
 * so menus leave it out until the section has something in it.
 */
export function useIsLiveLink(): (href: string) => boolean {
  const empty = useContext(EmptySectionsContext);
  return (href: string) => {
    const match = /^\/?#([\w-]+)$/.exec(href.trim());
    return !match || !empty.includes(match[1]);
  };
}
