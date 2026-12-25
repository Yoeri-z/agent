import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
	type ExtensionAPI,
	type ToolResultEvent,
	type ToolResultEventResult,
	isBashToolResult,
	isEditToolResult,
	isToolCallEventType,
} from "@earendil-works/pi-coding-agent";
import type { TextContent } from "@earendil-works/pi-ai";

type BashResultEvent = Extract<ToolResultEvent, { toolName: "bash" }>;
type EditResultEvent = Extract<ToolResultEvent, { toolName: "edit" }>;

const TIMEOUT_S = 300;
const MAX_OUTPUT_CHARS = 12_000;
const EDIT_SNIPPET_CHARS = 3_000;
const OUTPUT_DIR = join(tmpdir(), "pi-optimizers-output");

let outputCounter = 0;

const countLines = (text: string) => (text === "" ? 0 : text.split("\n").length - (text.endsWith("\n") ? 1 : 0));

function truncateMiddle(text: string, fullPath?: string): string {
	if (text.length <= MAX_OUTPUT_CHARS) return text;

	const headBudget = Math.floor(MAX_OUTPUT_CHARS / 3);
	const tailBudget = MAX_OUTPUT_CHARS - headBudget;

	let headEnd = text.lastIndexOf("\n", headBudget);
	if (headEnd < headBudget / 2) headEnd = headBudget;
	else headEnd += 1;

	let tailStart = text.indexOf("\n", text.length - tailBudget);
	if (tailStart === -1 || tailStart - (text.length - tailBudget) > tailBudget / 2) tailStart = text.length - tailBudget;
	else tailStart += 1;

	const head = text.slice(0, headEnd);
	const tail = text.slice(tailStart);
	const totalLines = countLines(text);
	const firstOmitted = countLines(head) + (head.endsWith("\n") || head === "" ? 1 : 0);
	const lastOmitted = totalLines - countLines(tail) + (tail.startsWith("\n") || text[tailStart - 1] === "\n" ? 0 : 1);
	const omittedChars = tailStart - headEnd;
	const where = fullPath
		? ` Full output (${totalLines} lines): ${fullPath}. Search it with grep -n PATTERN ${fullPath}, or print a range with sed -n 'START,ENDp' ${fullPath}.`
		: "";
	const marker = `${head.endsWith("\n") ? "" : "\n"}[... ${omittedChars} chars omitted (lines ${firstOmitted}-${Math.max(firstOmitted, lastOmitted)} of ${totalLines}).${where} ...]\n`;

	return head + marker + tail;
}

function saveOutput(raw: string): string | undefined {
	try {
		mkdirSync(OUTPUT_DIR, { recursive: true });
		const path = join(OUTPUT_DIR, `bash-${process.pid}-${++outputCounter}.log`);
		writeFileSync(path, raw, "utf-8");
		return path;
	} catch (error) {
		console.error(`[optimizers] Failed to save output: ${String(error)}`);
		return undefined;
	}
}

function readOutput(path: string): string | undefined {
	try {
		return readFileSync(path, "utf-8");
	} catch (error) {
		console.error(`[optimizers] Failed to read ${path}: ${String(error)}`);
		return undefined;
	}
}

function trailingNotes(text: string): string {
	const start = text.lastIndexOf("\n\n[Showing lines ");
	if (start === -1) return "";

	const end = text.indexOf("]", start);
	if (end === -1) return "";

	const rest = text.slice(end + 1).trim();
	return rest ? `\n\n${rest}` : "";
}

function optimizeBash(event: BashResultEvent): ToolResultEventResult | undefined {
	const baseText = event.content
		.filter((block): block is TextContent => block.type === "text")
		.map((block) => block.text)
		.join("");
	const baseTruncated = Boolean(event.details?.truncation?.truncated);
	if (baseText.length <= MAX_OUTPUT_CHARS && !baseTruncated) return;

	let raw = baseText;
	let notes = "";
	const existingPath = event.details?.fullOutputPath;

	if (existingPath) {
		const full = readOutput(existingPath);
		if (full === undefined) return;

		raw = full;
		notes = trailingNotes(baseText);
	}

	const fullPath = existingPath ?? saveOutput(raw);
	const content: TextContent[] = [{ type: "text", text: truncateMiddle(raw, fullPath) + notes }];

	return { content, details: { fullOutputPath: fullPath } };
}

function optimizeEdit(event: EditResultEvent): ToolResultEventResult | undefined {
	if (event.isError || !event.details?.diff) return;

	const diff = event.details.diff;
	const snippet = diff.length > EDIT_SNIPPET_CHARS
		? `${diff.slice(0, EDIT_SNIPPET_CHARS)}\n[... diff cut; read the file to see the rest]`
		: diff;
	const { path, edits } = event.input as { path: string; edits: unknown[] };
	const content: TextContent[] = [
		{
			type: "text",
			text: `Edited ${path} (${edits.length} replacement${edits.length === 1 ? "" : "s"}). Changed lines (- old, + new):\n${snippet}`,
		},
	];

	return { content };
}

export default function optimizers(pi: ExtensionAPI): void {
	pi.on("tool_call", async (event) => {
		if (isToolCallEventType("bash", event) && event.input.timeout === undefined) event.input.timeout = TIMEOUT_S;
	});

	pi.on("tool_result", async (event) => {
		if (isBashToolResult(event)) return optimizeBash(event);
		if (isEditToolResult(event)) return optimizeEdit(event);
	});
}
