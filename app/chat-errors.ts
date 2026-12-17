import { strings } from "./strings";

export const chatErrorMessages = strings.errors;

export type ChatErrorCode = keyof typeof chatErrorMessages;
