import { a as TSS_SERVER_FUNCTION, o as getServerFnById } from "./server-3N6MPjjx.mjs";
// node_modules/.nitro/vite/services/ssr/assets/createSsrRpc-CYMrOxm6.js
var createSsrRpc = (functionId) => {
	const url = "/_serverFn/" + functionId;
	const serverFnMeta = { id: functionId };
	const fn = async (...args) => {
		return (await getServerFnById(functionId, { origin: "server" }))(...args);
	};
	return Object.assign(fn, {
		url,
		serverFnMeta,
		[TSS_SERVER_FUNCTION]: true
	});
};
export { createSsrRpc as t };
