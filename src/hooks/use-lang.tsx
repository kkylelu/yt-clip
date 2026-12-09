import { createContext, useContext } from "react";

import { dictionaries, type Dictionary, type Lang } from "@/lib/i18n";

/** Provided once in __root.tsx from the `lang` URL param; Chinese without a provider. */
export const LangContext = createContext<Lang>("zh");

export function useLang(): Lang {
  return useContext(LangContext);
}

export function useT(): Dictionary {
  return dictionaries[useContext(LangContext)];
}
