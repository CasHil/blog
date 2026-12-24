const CALL = /(?<=\w)\(/g

export const breakAfterCalls = (html: string) => html.replace(CALL, '(<wbr>')
