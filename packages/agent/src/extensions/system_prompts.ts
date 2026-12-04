// TODO: the restriction on the supported file types comes from pi. If we ever move away from pi, we will
// have to change this prompt.
export const readFileDescription = `Used to read the contents of the specified file on the available filesystem.
For text files, returns text content. For supported image files, returns image content that the model can inspect.
PDF files are not supported by this reader.
The supported image file types are JPEG, PNG, GIF, and WebP.
This tool can only read files, not directories.`;

export const writeFileDescription = `Writes a file to the local filesystem.
This tool will overwrite the existing file if there is one at the provided path.
Prefer the Edit tool for modifying existing files, if the tool exists – it only sends the diff.
Only use emojis if the user explicitly requests it. Avoid writing emojis to files unless asked.`;

export const editFileDescription = `Performs exact string replacements in files. 
The old_text must match exactly (including whitespace and newlines). 
Use this for precise, surgical edits. 
For new files or complete rewrites, use write_file instead. 
Set replace_all to true to replace every occurrence; otherwise the text must appear exactly once. 
Run read_file and edit_file for the same file sequentially: wait for either call
to finish before starting the other. Never run them together in a parallel tool batch.
Read the content you intend to change before editing. Files may change after your read
because of the user, another agent, or an external process. Prefer attempting an edit
from your existing read when you expect the target lines to be unchanged; an unnecessary
reread is not required. Exact single-target edits can proceed when the complete affected
lines still match your read at the same line numbers, even if other parts changed.
If freshness checks reject the edit, reread the relevant content and reconsider the
change before retrying. When a file is being actively edited, prefer a fresh read
immediately before editing. Fuzzy edits and replace_all require the whole file to be
unchanged since your last read.`;

export const globDescription = `Fast file pattern matching tool that returns paths of files matching a glob pattern.
Use this to find files by name or extension (e.g. "**/*.ts", "src/**/*.test.js", "package.json").
Returns matching file paths as a list.
Supports standard glob syntax: * (any characters in a segment), ** (any nested directories),
? (single character), {a,b} (alternatives), [abc] (character classes).
Use this tool when you need to discover files by name pattern — for searching file *contents*, use a different tool.`;

export const grepDescription = `Fast content-search tool that finds lines matching a regular expression across files.
Use this when you need to locate *content* in the filesystem/codebase (e.g. "where is this function called?"),
not when you need to find files *by name* (use glob for that).
Prefer narrow searches: use \`path\`, add \`include\` when you know the likely file pattern, and start with a modest \`limit\`.
If you can predict the likely files by name first, use \`glob\` to discover them before running a broad content search.
Returns results grouped by file: each file path on its own line, followed by "  line: matching text" for each hit, capped at the configured limit.
The exact regex dialect depends on which backend is available — see the grep backend note in the environment section for the safe syntax subset to use.`;

export const bashDescription = `
Purpose: Execute a command in the user's default shell.
When to Use: Terminal operations: git, npm, docker, pytest, etc.
Commands that modify system state
Running builds, tests, servers

When NOT to Use:
File reading (use Read instead of cat/head/tail)
File editing (use Edit instead of sed/awk)
File writing (use Write instead of echo >)
File searching (use Glob instead of find/ls)
`;

export const webFetchDescription = `Fetch a public web page or text document over HTTP/HTTPS.
Use this when current knowledge is insufficient and you need the latest page contents.
Returns cleaned, truncated text from public pages. All content fetched will be capped at 1 GB.
This tool cannot log in, click, run JavaScript, use cookies, or access private browser sessions.
It may fail on client-rendered pages, protected sites, PDFs, or unsupported content types.`;

export const webSearchDescription = `Run a web search and return the top results as a list of links.
Use this when you need to discover relevant pages on the open web for a topic.
Results are returned as title + URL + snippet. This tool does NOT fetch the contents of the linked pages —
after picking a result, use fetch_url to retrieve the page body.
Keep queries concise and specific for better results.`;

export const addTodoDescription = 'Add a new todo item';

export const completeTodoDescription = 'Mark a todo item as completed';

export const listTodosDescription = 'List all todo items';

export const setChatTitleDescription =
	'Set the short display title for the current chat.';

export const spawnDescription =
	'Spawn a child agent to perform a task. Provide a short task-derived name for display; the child runs to completion and returns its final response.';

export const skillDescription = `Load a skill's instructions by name.
Available skills and when to use them are listed in the system prompt under "Skills".
Follow the returned instructions for the rest of the task.`;
