// src/canvas/proxy.ts
var reply = (status, message) => ({
	status,
	headers: { "content-type": "application/json" },
	body: JSON.stringify({ proxyError: message })
});
var one = (value) => Array.isArray(value) ? value[0] : value;
/** The Canvas origin ("https://school.instructure.com"), or null if it isn't a plain https address. */
function canvasOrigin(text) {
	try {
		const url = new URL(text.trim());
		if (url.protocol !== "https:" || url.username || url.password) return null;
		return url.origin;
	} catch {
		return null;
	}
}
/** A Canvas calendar feed: "/feeds/calendars/user_AbC123.ics". */
var isFeedPath = (path) => /^\/feeds\/calendars\/[\w-]+\.ics$/.test(path);
/** On our own servers: browsers always send this, and a page on another site would say "cross-site" and is refused. */
var sameSite = (headers) => one(headers["sec-fetch-site"]) === "same-origin";
/**
* `admit` decides who may use it: our own pages on the dev server, the app's address and key on the Worker (worker.ts).
* The rest of the rules are the same everywhere.
*/
async function canvasProxy(request, fetchImpl = fetch, admit = sameSite) {
	if (request.method !== "GET") return reply(405, "Only reading from Canvas is allowed.");
	if (!admit(request.headers)) return reply(403, "Only this app may use the Canvas pass-through.");
	const origin = canvasOrigin(one(request.headers["x-canvas-base"]) ?? "");
	if (!origin) return reply(400, "The Canvas address must start with https://.");
	const path = request.path;
	const feed = isFeedPath(path);
	if (!feed && !/^\/api\/v1\/[\w\-/.]*(\?[^#]*)?$/.test(path) || path.includes("..")) return reply(400, "That is not a Canvas API address.");
	const auth = one(request.headers["authorization"]);
	if (!feed && !auth?.startsWith("Bearer ")) return reply(401, "No access token was sent.");
	let upstream;
	try {
		upstream = await fetchImpl(origin + path, {
			headers: feed ? { accept: "text/calendar" } : {
				authorization: auth,
				accept: "application/json"
			},
			redirect: "manual",
			signal: AbortSignal.timeout(2e4)
		});
	} catch (error) {
		return reply(502, error?.name === "TimeoutError" ? "Canvas took too long to answer." : `Couldn't reach ${new URL(origin).hostname}.`);
	}
	if (upstream.status >= 300 && upstream.status < 400) return reply(502, "Canvas sent a redirect instead of data. Check the address.");
	const headers = { "content-type": upstream.headers.get("content-type") ?? "application/json" };
	const link = upstream.headers.get("link");
	if (link) headers["x-canvas-link"] = link;
	return {
		status: upstream.status,
		headers,
		body: await upstream.text()
	};
}
// src/canvas/vercel.ts
var json = (status, message) => new Response(JSON.stringify({ proxyError: message }), {
	status,
	headers: {
		"content-type": "application/json",
		"cache-control": "no-store"
	}
});
/** The Canvas path and query the page asked for, from either the original or the rewritten address. */
function askedPath(url) {
	const own = url.pathname.match(/^\/canvas-proxy(\/.*)$/);
	const params = new URLSearchParams(url.search);
	const rewritten = params.get("__path");
	params.delete("__path");
	if (rewritten !== null && params.get("path") === rewritten) params.delete("path");
	const rest = params.toString();
	const path = own ? own[1] : rewritten !== null ? "/" + rewritten.replace(/^\/+/, "") : null;
	return path === null ? null : path + (rest ? `?${rest}` : "");
}
/** Whether the pass-through may talk to this Canvas origin: https on port 443 at *.instructure.com, or one listed in CANVAS_ORIGIN. */
function allowedSchool(origin, env) {
	const url = new URL(origin);
	if (url.protocol === "https:" && !url.port && /^[a-z0-9-]+(\.[a-z0-9-]+)*\.instructure\.com$/.test(url.hostname)) return true;
	return (env.CANVAS_ORIGIN ?? "").split(",").map((text) => canvasOrigin(text)).includes(origin);
}
async function handleVercel(request, env, fetchImpl = fetch) {
	const school = canvasOrigin(request.headers.get("x-canvas-base") ?? "");
	if (!school) return json(400, "The Canvas address must start with https://.");
	if (!allowedSchool(school, env)) return json(403, `This pass-through only talks to Canvas sites on instructure.com. To use ${new URL(school).hostname}, add it to CANVAS_ORIGIN in Vercel.`);
	const path = askedPath(new URL(request.url));
	if (!path) return json(400, "That is not a Canvas API address.");
	const answer = await canvasProxy({
		method: request.method,
		path,
		headers: Object.fromEntries(request.headers)
	}, fetchImpl, sameSite);
	return new Response(answer.body, {
		status: answer.status,
		headers: {
			...answer.headers,
			"cache-control": "no-store"
		}
	});
}
// src/canvas/vercelEntry.ts
var env = globalThis.process?.env ?? {};
function GET(request) {
	return handleVercel(request, { CANVAS_ORIGIN: env.CANVAS_ORIGIN }).catch(() => new Response("{\"proxyError\":\"The pass-through failed.\"}", {
		status: 500,
		headers: { "content-type": "application/json" }
	}));
}
export { GET };
