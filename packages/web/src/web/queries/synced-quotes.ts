import { orpc } from "../lib/api";

export const quoteListOptions = (account: string) => orpc.syncedQuotes.list.queryOptions({ input: { account }, enabled: !!account, retry: false });
export const quoteSaveOptions = orpc.syncedQuotes.save.mutationOptions();
export const quoteDeleteOptions = orpc.syncedQuotes.remove.mutationOptions();
export const quoteImportOptions = orpc.syncedQuotes.importOne.mutationOptions();
