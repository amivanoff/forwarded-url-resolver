import * as vscode from 'vscode';

const TOOL_NAME = 'forwarded-url-resolver_resolveForwardedUrl';
const RESOLVE_URL_COMMAND = 'forwarded-url-resolver.resolveForwardedUrl';

interface ToolInput {
	url: string;
}

interface ResolutionResult {
	remoteUri: vscode.Uri;
	externalUri: vscode.Uri;
}

class ForwardedUrlResolverTool implements vscode.LanguageModelTool<ToolInput> {
	prepareInvocation(options: vscode.LanguageModelToolInvocationPrepareOptions<ToolInput>) {
		const requestedUrl = normalizeUrlInput(options.input.url);

		return {
			invocationMessage: `Resolving ${requestedUrl} for the current workspace`,
		};
	}

	async invoke(options: vscode.LanguageModelToolInvocationOptions<ToolInput>) {
		const resolution = await resolveForwardedUrl(options.input.url);
		const clientUrl = resolution.externalUri.toString(true);
		const remoteUrl = resolution.remoteUri.toString(true);
		const summary = [
			'Forwarded URL resolved.',
			`Client URL: ${clientUrl}`,
			`Remote target: ${remoteUrl}`,
		].join('\n');

		return new vscode.LanguageModelToolResult([
			new vscode.LanguageModelTextPart(summary),
			vscode.LanguageModelDataPart.json({
				clientUrl,
				remoteUrl,
			}),
		]);
	}
}

export function activate(context: vscode.ExtensionContext) {
	context.subscriptions.push(vscode.lm.registerTool(TOOL_NAME, new ForwardedUrlResolverTool()));
	context.subscriptions.push(vscode.commands.registerCommand(RESOLVE_URL_COMMAND, showForwardedUrl));
}

export function deactivate() {
	return undefined;
}

async function showForwardedUrl(): Promise<void> {
	try {
		const requestedUrl = await vscode.window.showInputBox({
			title: 'Resolve forwarded URL',
			prompt: 'Enter the raw URL to resolve for this workspace window',
			placeHolder: 'http://localhost:3000',
			ignoreFocusOut: true,
			validateInput: (value) => validateUrlInput(value),
		});
		if (requestedUrl === undefined) {
			return;
		}

		const resolution = await resolveForwardedUrl(requestedUrl);
		const url = resolution.externalUri.toString(true);
		await vscode.env.clipboard.writeText(url);

		const action = await vscode.window.showInformationMessage(
			`Copied resolved URL to the clipboard: ${url}`,
			'Open'
		);

		if (action === 'Open') {
			await vscode.env.openExternal(resolution.externalUri);
		}
	} catch (error) {
		void vscode.window.showErrorMessage(asErrorMessage(error));
	}
}

async function resolveForwardedUrl(requestedUrl: string): Promise<ResolutionResult> {
	const remoteUri = parseResolvableUrl(requestedUrl);
	const externalUri = await vscode.env.asExternalUri(remoteUri);

	return {
		remoteUri,
		externalUri,
	};
}

function parseResolvableUrl(url: string): vscode.Uri {
	const normalizedUrl = normalizeUrlInput(url);
	const parsed = vscode.Uri.parse(normalizedUrl);
	if (parsed.scheme !== 'http' && parsed.scheme !== 'https') {
		throw new Error('Only http and https URLs are supported.');
	}

	if (!parsed.authority) {
		throw new Error('The URL must include a host and port, for example http://localhost:3000.');
	}

	return parsed;
}

function normalizeUrlInput(url: string): string {
	const trimmed = url.trim();
	if (!trimmed) {
		throw new Error('A URL is required.');
	}

	return trimmed;
}

function validateUrlInput(url: string): string | undefined {
	try {
		parseResolvableUrl(url);
		return undefined;
	} catch (error) {
		return asErrorMessage(error);
	}
}

function asErrorMessage(error: unknown): string {
	return error instanceof Error ? error.message : String(error);
}
