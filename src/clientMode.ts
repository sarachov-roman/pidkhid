import { createContext, useContext } from 'react';
import type { Client } from './cloud/account';

/** Тренер відкриває журнал учня без акаунта: календар, тренування, прогрес цього учня */
export const ClientModeCtx = createContext<{ open: (c: Client) => void }>({ open: () => {} });
export const useClientMode = () => useContext(ClientModeCtx);
