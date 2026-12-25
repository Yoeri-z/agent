import { readFileSync } from "node:fs";
import { join } from "node:path";
import { getAgentDir, type ExtensionAPI, type ExtensionContext } from "@earendil-works/pi-coding-agent";

const MODES = ["build", "plan", "spec"] as const;
type Mode = (typeof MODES)[number];
type ModeState = { mode: Mode; args: string };

const MODE_DIR = join(getAgentDir(), "modes");
const DESCRIPTIONS: Record<Mode, string> = {
	build: "Start a new session in build mode (default)",
	plan: "Start a new session in plan mode",
	spec: "Start a new session in spec mode",
};

function readMode(ctx: ExtensionContext): ModeState {
	for (const entry of ctx.sessionManager.getBranch().reverse()) {
		if (entry.type !== "custom" || entry.customType !== "mode") continue;
		const data = entry.data as Partial<ModeState> | undefined;
		if (data && MODES.includes(data.mode as Mode)) return { mode: data.mode as Mode, args: data.args ?? "" };
	}
	return { mode: "build", args: "" };
}

function loadModePrompt(state: ModeState): string {
	if (state.mode === "build") return "";

	try {
		const text = readFileSync(join(MODE_DIR, `${state.mode}.md`), "utf-8");
		return text.replaceAll("$1", state.args).replaceAll("$ARGUMENTS", state.args).replaceAll("$@", state.args);
	} catch (error) {
		console.error(`[modes] Failed to load ${state.mode} prompt: ${String(error)}`);
		return "";
	}
}

export default function modes(pi: ExtensionAPI): void {
	let state: ModeState = { mode: "build", args: "" };

	const sync = (ctx: ExtensionContext) => {
		state = readMode(ctx);
		ctx.ui.setStatus("mode", `mode: ${state.mode}`);
	};

	pi.on("session_start", async (_event, ctx) => sync(ctx));
	pi.on("session_tree", async (_event, ctx) => sync(ctx));

	pi.on("before_agent_start", async (event) => {
		const prompt = loadModePrompt(state);
		if (prompt) event.systemPromptOptions.sections = { ...event.systemPromptOptions.sections, mode: prompt };
	});

	for (const mode of MODES) {
		pi.registerCommand(mode, {
			description: DESCRIPTIONS[mode],
			handler: async (args, ctx) => {
				const trimmed = args.trim();
				try {
					await ctx.waitForIdle();
					await ctx.newSession({
						setup: async (sm) => {
							sm.appendCustomEntry("mode", { mode, args: trimmed });
						},
						withSession: async (newCtx) => {
							newCtx.ui.notify(`Started new ${mode} session`, "info");
						},
					});
				} catch (error) {
					console.error(`[modes] Failed to start ${mode} session: ${String(error)}`);
					ctx.ui.notify(`Failed to start ${mode} session: ${String(error)}`, "error");
				}
			},
		});
	}
}
