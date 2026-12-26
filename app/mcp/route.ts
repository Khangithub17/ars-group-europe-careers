// The hosted ChatGPT site handles notifications with its own trusted dispatch.
// Standalone hosting deliberately does not expose candidate records over MCP.
export async function POST(){return new Response('Not found',{status:404})}
