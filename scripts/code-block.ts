const CODE_BLOCK = /<pre>[\s\S]*?<\/pre>/g
const CALL = /(?<=\w)\(/g

export const breakAfterCalls = (html: string) => html.replace(CODE_BLOCK, (block) => block.replace(CALL, '(<wbr>'))
