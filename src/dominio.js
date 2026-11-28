/* Regras de leitura, preferências e criação de diárias do EON incorporadas para uso autônomo: notas, máscara de credenciais, conexões, diárias, tarefas e projetos. Inclui yaml 2.9.1.
Copyright Eemeli Aro <eemeli@gmail.com>

Permission to use, copy, modify, and/or distribute this software for any purpose
with or without fee is hereby granted, provided that the above copyright notice
and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH
REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY AND
FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT,
INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM LOSS
OF USE, DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR OTHER
TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR PERFORMANCE OF
THIS SOFTWARE.
*/
var Dominio = (function(exports) {
	Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
	//#region src/comum/caminhos.ts
	/** A última parte do caminho: o nome do arquivo (ou da pasta), com a extensão. */
	const ultimaParte = (caminho) => caminho.slice(caminho.lastIndexOf("/") + 1);
	/** A pasta que contém o caminho, sem `/` no fim; vazia na raiz do vault. */
	const pastaDe = (caminho) => caminho.slice(0, Math.max(0, caminho.lastIndexOf("/")));
	/** O caminho sem o `.md` do fim, com qualquer caixa (`.MD`). */
	const semMd = (caminho) => caminho.replace(/\.md$/i, "");
	/** O nome da nota: o nome do arquivo sem `.md` — é por ele que os wikilinks resolvem (ADR-0003). */
	const nomeDaNota = (caminho) => semMd(ultimaParte(caminho));
	/** O arquivo é uma nota: termina em `.md`, com qualquer caixa. */
	const ehNota = (caminho) => caminho.toLowerCase().endsWith(".md");
	/** A ordem dos caminhos no vault interpretado: a dos pontos de código, igual em qualquer máquina. */
	const emOrdemDeCaminho = (a, b) => a < b ? -1 : a > b ? 1 : 0;
	/**
	* O nome ou o caminho na forma de comparar: sem diferença de maiúsculas e com o acento composto ou
	* decomposto igual (NFC) — como o Windows e o macOS comparam os nomes dos arquivos, e como os links
	* chegam às notas (ADR-0003). Dois nomes são o mesmo quando as formas de comparar são iguais.
	*/
	const paraComparar = (texto) => texto.normalize("NFC").toLowerCase();
	//#endregion
	//#region node_modules/yaml/browser/dist/nodes/identity.js
	const ALIAS = Symbol.for("yaml.alias");
	const DOC = Symbol.for("yaml.document");
	const MAP = Symbol.for("yaml.map");
	const PAIR = Symbol.for("yaml.pair");
	const SCALAR$1 = Symbol.for("yaml.scalar");
	const SEQ = Symbol.for("yaml.seq");
	const NODE_TYPE = Symbol.for("yaml.node.type");
	const isAlias = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === ALIAS;
	const isDocument = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === DOC;
	const isMap = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === MAP;
	const isPair = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === PAIR;
	const isScalar = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === SCALAR$1;
	const isSeq = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === SEQ;
	function isCollection(node) {
		if (node && typeof node === "object") switch (node[NODE_TYPE]) {
			case MAP:
			case SEQ: return true;
		}
		return false;
	}
	function isNode(node) {
		if (node && typeof node === "object") switch (node[NODE_TYPE]) {
			case ALIAS:
			case MAP:
			case SCALAR$1:
			case SEQ: return true;
		}
		return false;
	}
	const hasAnchor = (node) => (isScalar(node) || isCollection(node)) && !!node.anchor;
	//#endregion
	//#region node_modules/yaml/browser/dist/visit.js
	const BREAK$1 = Symbol("break visit");
	const SKIP$1 = Symbol("skip children");
	const REMOVE$1 = Symbol("remove node");
	/**
	* Apply a visitor to an AST node or document.
	*
	* Walks through the tree (depth-first) starting from `node`, calling a
	* `visitor` function with three arguments:
	*   - `key`: For sequence values and map `Pair`, the node's index in the
	*     collection. Within a `Pair`, `'key'` or `'value'`, correspondingly.
	*     `null` for the root node.
	*   - `node`: The current node.
	*   - `path`: The ancestry of the current node.
	*
	* The return value of the visitor may be used to control the traversal:
	*   - `undefined` (default): Do nothing and continue
	*   - `visit.SKIP`: Do not visit the children of this node, continue with next
	*     sibling
	*   - `visit.BREAK`: Terminate traversal completely
	*   - `visit.REMOVE`: Remove the current node, then continue with the next one
	*   - `Node`: Replace the current node, then continue by visiting it
	*   - `number`: While iterating the items of a sequence or map, set the index
	*     of the next step. This is useful especially if the index of the current
	*     node has changed.
	*
	* If `visitor` is a single function, it will be called with all values
	* encountered in the tree, including e.g. `null` values. Alternatively,
	* separate visitor functions may be defined for each `Map`, `Pair`, `Seq`,
	* `Alias` and `Scalar` node. To define the same visitor function for more than
	* one node type, use the `Collection` (map and seq), `Value` (map, seq & scalar)
	* and `Node` (alias, map, seq & scalar) targets. Of all these, only the most
	* specific defined one will be used for each node.
	*/
	function visit$1(node, visitor) {
		const visitor_ = initVisitor(visitor);
		if (isDocument(node)) {
			if (visit_(null, node.contents, visitor_, Object.freeze([node])) === REMOVE$1) node.contents = null;
		} else visit_(null, node, visitor_, Object.freeze([]));
	}
	/** Terminate visit traversal completely */
	visit$1.BREAK = BREAK$1;
	/** Do not visit the children of the current node */
	visit$1.SKIP = SKIP$1;
	/** Remove the current node */
	visit$1.REMOVE = REMOVE$1;
	function visit_(key, node, visitor, path) {
		const ctrl = callVisitor(key, node, visitor, path);
		if (isNode(ctrl) || isPair(ctrl)) {
			replaceNode(key, path, ctrl);
			return visit_(key, ctrl, visitor, path);
		}
		if (typeof ctrl !== "symbol") {
			if (isCollection(node)) {
				path = Object.freeze(path.concat(node));
				for (let i = 0; i < node.items.length; ++i) {
					const ci = visit_(i, node.items[i], visitor, path);
					if (typeof ci === "number") i = ci - 1;
					else if (ci === BREAK$1) return BREAK$1;
					else if (ci === REMOVE$1) {
						node.items.splice(i, 1);
						i -= 1;
					}
				}
			} else if (isPair(node)) {
				path = Object.freeze(path.concat(node));
				const ck = visit_("key", node.key, visitor, path);
				if (ck === BREAK$1) return BREAK$1;
				else if (ck === REMOVE$1) node.key = null;
				const cv = visit_("value", node.value, visitor, path);
				if (cv === BREAK$1) return BREAK$1;
				else if (cv === REMOVE$1) node.value = null;
			}
		}
		return ctrl;
	}
	/**
	* Apply an async visitor to an AST node or document.
	*
	* Walks through the tree (depth-first) starting from `node`, calling a
	* `visitor` function with three arguments:
	*   - `key`: For sequence values and map `Pair`, the node's index in the
	*     collection. Within a `Pair`, `'key'` or `'value'`, correspondingly.
	*     `null` for the root node.
	*   - `node`: The current node.
	*   - `path`: The ancestry of the current node.
	*
	* The return value of the visitor may be used to control the traversal:
	*   - `Promise`: Must resolve to one of the following values
	*   - `undefined` (default): Do nothing and continue
	*   - `visit.SKIP`: Do not visit the children of this node, continue with next
	*     sibling
	*   - `visit.BREAK`: Terminate traversal completely
	*   - `visit.REMOVE`: Remove the current node, then continue with the next one
	*   - `Node`: Replace the current node, then continue by visiting it
	*   - `number`: While iterating the items of a sequence or map, set the index
	*     of the next step. This is useful especially if the index of the current
	*     node has changed.
	*
	* If `visitor` is a single function, it will be called with all values
	* encountered in the tree, including e.g. `null` values. Alternatively,
	* separate visitor functions may be defined for each `Map`, `Pair`, `Seq`,
	* `Alias` and `Scalar` node. To define the same visitor function for more than
	* one node type, use the `Collection` (map and seq), `Value` (map, seq & scalar)
	* and `Node` (alias, map, seq & scalar) targets. Of all these, only the most
	* specific defined one will be used for each node.
	*/
	async function visitAsync(node, visitor) {
		const visitor_ = initVisitor(visitor);
		if (isDocument(node)) {
			if (await visitAsync_(null, node.contents, visitor_, Object.freeze([node])) === REMOVE$1) node.contents = null;
		} else await visitAsync_(null, node, visitor_, Object.freeze([]));
	}
	/** Terminate visit traversal completely */
	visitAsync.BREAK = BREAK$1;
	/** Do not visit the children of the current node */
	visitAsync.SKIP = SKIP$1;
	/** Remove the current node */
	visitAsync.REMOVE = REMOVE$1;
	async function visitAsync_(key, node, visitor, path) {
		const ctrl = await callVisitor(key, node, visitor, path);
		if (isNode(ctrl) || isPair(ctrl)) {
			replaceNode(key, path, ctrl);
			return visitAsync_(key, ctrl, visitor, path);
		}
		if (typeof ctrl !== "symbol") {
			if (isCollection(node)) {
				path = Object.freeze(path.concat(node));
				for (let i = 0; i < node.items.length; ++i) {
					const ci = await visitAsync_(i, node.items[i], visitor, path);
					if (typeof ci === "number") i = ci - 1;
					else if (ci === BREAK$1) return BREAK$1;
					else if (ci === REMOVE$1) {
						node.items.splice(i, 1);
						i -= 1;
					}
				}
			} else if (isPair(node)) {
				path = Object.freeze(path.concat(node));
				const ck = await visitAsync_("key", node.key, visitor, path);
				if (ck === BREAK$1) return BREAK$1;
				else if (ck === REMOVE$1) node.key = null;
				const cv = await visitAsync_("value", node.value, visitor, path);
				if (cv === BREAK$1) return BREAK$1;
				else if (cv === REMOVE$1) node.value = null;
			}
		}
		return ctrl;
	}
	function initVisitor(visitor) {
		if (typeof visitor === "object" && (visitor.Collection || visitor.Node || visitor.Value)) return Object.assign({
			Alias: visitor.Node,
			Map: visitor.Node,
			Scalar: visitor.Node,
			Seq: visitor.Node
		}, visitor.Value && {
			Map: visitor.Value,
			Scalar: visitor.Value,
			Seq: visitor.Value
		}, visitor.Collection && {
			Map: visitor.Collection,
			Seq: visitor.Collection
		}, visitor);
		return visitor;
	}
	function callVisitor(key, node, visitor, path) {
		if (typeof visitor === "function") return visitor(key, node, path);
		if (isMap(node)) return visitor.Map?.(key, node, path);
		if (isSeq(node)) return visitor.Seq?.(key, node, path);
		if (isPair(node)) return visitor.Pair?.(key, node, path);
		if (isScalar(node)) return visitor.Scalar?.(key, node, path);
		if (isAlias(node)) return visitor.Alias?.(key, node, path);
	}
	function replaceNode(key, path, node) {
		const parent = path[path.length - 1];
		if (isCollection(parent)) parent.items[key] = node;
		else if (isPair(parent)) {
			if (key === "key") parent.key = node;
			else parent.value = node;
		} else if (isDocument(parent)) parent.contents = node;
		else {
			const pt = isAlias(parent) ? "alias" : "scalar";
			throw new Error(`Cannot replace node with ${pt} parent`);
		}
	}
	//#endregion
	//#region node_modules/yaml/browser/dist/doc/directives.js
	const escapeChars = {
		"!": "%21",
		",": "%2C",
		"[": "%5B",
		"]": "%5D",
		"{": "%7B",
		"}": "%7D"
	};
	const escapeTagName = (tn) => tn.replace(/[!,[\]{}]/g, (ch) => escapeChars[ch]);
	var Directives = class Directives {
		constructor(yaml, tags) {
			/**
			* The directives-end/doc-start marker `---`. If `null`, a marker may still be
			* included in the document's stringified representation.
			*/
			this.docStart = null;
			/** The doc-end marker `...`.  */
			this.docEnd = false;
			this.yaml = Object.assign({}, Directives.defaultYaml, yaml);
			this.tags = Object.assign({}, Directives.defaultTags, tags);
		}
		clone() {
			const copy = new Directives(this.yaml, this.tags);
			copy.docStart = this.docStart;
			return copy;
		}
		/**
		* During parsing, get a Directives instance for the current document and
		* update the stream state according to the current version's spec.
		*/
		atDocument() {
			const res = new Directives(this.yaml, this.tags);
			switch (this.yaml.version) {
				case "1.1":
					this.atNextDocument = true;
					break;
				case "1.2":
					this.atNextDocument = false;
					this.yaml = {
						explicit: Directives.defaultYaml.explicit,
						version: "1.2"
					};
					this.tags = Object.assign({}, Directives.defaultTags);
			}
			return res;
		}
		/**
		* @param onError - May be called even if the action was successful
		* @returns `true` on success
		*/
		add(line, onError) {
			if (this.atNextDocument) {
				this.yaml = {
					explicit: Directives.defaultYaml.explicit,
					version: "1.1"
				};
				this.tags = Object.assign({}, Directives.defaultTags);
				this.atNextDocument = false;
			}
			const parts = line.trim().split(/[ \t]+/);
			const name = parts.shift();
			switch (name) {
				case "%TAG": {
					if (parts.length !== 2) {
						onError(0, "%TAG directive should contain exactly two parts");
						if (parts.length < 2) return false;
					}
					const [handle, prefix] = parts;
					this.tags[handle] = prefix;
					return true;
				}
				case "%YAML": {
					this.yaml.explicit = true;
					if (parts.length !== 1) {
						onError(0, "%YAML directive should contain exactly one part");
						return false;
					}
					const [version] = parts;
					if (version === "1.1" || version === "1.2") {
						this.yaml.version = version;
						return true;
					} else {
						const isValid = /^\d+\.\d+$/.test(version);
						onError(6, `Unsupported YAML version ${version}`, isValid);
						return false;
					}
				}
				default:
					onError(0, `Unknown directive ${name}`, true);
					return false;
			}
		}
		/**
		* Resolves a tag, matching handles to those defined in %TAG directives.
		*
		* @returns Resolved tag, which may also be the non-specific tag `'!'` or a
		*   `'!local'` tag, or `null` if unresolvable.
		*/
		tagName(source, onError) {
			if (source === "!") return "!";
			if (source[0] !== "!") {
				onError(`Not a valid tag: ${source}`);
				return null;
			}
			if (source[1] === "<") {
				const verbatim = source.slice(2, -1);
				if (verbatim === "!" || verbatim === "!!") {
					onError(`Verbatim tags aren't resolved, so ${source} is invalid.`);
					return null;
				}
				if (source[source.length - 1] !== ">") onError("Verbatim tags must end with a >");
				return verbatim;
			}
			const [, handle, suffix] = source.match(/^(.*!)([^!]*)$/s);
			if (!suffix) onError(`The ${source} tag has no suffix`);
			const prefix = this.tags[handle];
			if (prefix) try {
				return prefix + decodeURIComponent(suffix);
			} catch (error) {
				onError(String(error));
				return null;
			}
			if (handle === "!") return source;
			onError(`Could not resolve tag: ${source}`);
			return null;
		}
		/**
		* Given a fully resolved tag, returns its printable string form,
		* taking into account current tag prefixes and defaults.
		*/
		tagString(tag) {
			for (const [handle, prefix] of Object.entries(this.tags)) if (tag.startsWith(prefix)) return handle + escapeTagName(tag.substring(prefix.length));
			return tag[0] === "!" ? tag : `!<${tag}>`;
		}
		toString(doc) {
			const lines = this.yaml.explicit ? [`%YAML ${this.yaml.version || "1.2"}`] : [];
			const tagEntries = Object.entries(this.tags);
			let tagNames;
			if (doc && tagEntries.length > 0 && isNode(doc.contents)) {
				const tags = {};
				visit$1(doc.contents, (_key, node) => {
					if (isNode(node) && node.tag) tags[node.tag] = true;
				});
				tagNames = Object.keys(tags);
			} else tagNames = [];
			for (const [handle, prefix] of tagEntries) {
				if (handle === "!!" && prefix === "tag:yaml.org,2002:") continue;
				if (!doc || tagNames.some((tn) => tn.startsWith(prefix))) lines.push(`%TAG ${handle} ${prefix}`);
			}
			return lines.join("\n");
		}
	};
	Directives.defaultYaml = {
		explicit: false,
		version: "1.2"
	};
	Directives.defaultTags = { "!!": "tag:yaml.org,2002:" };
	//#endregion
	//#region node_modules/yaml/browser/dist/doc/anchors.js
	/**
	* Verify that the input string is a valid anchor.
	*
	* Will throw on errors.
	*/
	function anchorIsValid(anchor) {
		if (/[\x00-\x19\s,[\]{}]/.test(anchor)) {
			const msg = `Anchor must not contain whitespace or control characters: ${JSON.stringify(anchor)}`;
			throw new Error(msg);
		}
		return true;
	}
	function anchorNames(root) {
		const anchors = /* @__PURE__ */ new Set();
		visit$1(root, { Value(_key, node) {
			if (node.anchor) anchors.add(node.anchor);
		} });
		return anchors;
	}
	/** Find a new anchor name with the given `prefix` and a one-indexed suffix. */
	function findNewAnchor(prefix, exclude) {
		for (let i = 1;; ++i) {
			const name = `${prefix}${i}`;
			if (!exclude.has(name)) return name;
		}
	}
	function createNodeAnchors(doc, prefix) {
		const aliasObjects = [];
		const sourceObjects = /* @__PURE__ */ new Map();
		let prevAnchors = null;
		return {
			onAnchor: (source) => {
				aliasObjects.push(source);
				prevAnchors ?? (prevAnchors = anchorNames(doc));
				const anchor = findNewAnchor(prefix, prevAnchors);
				prevAnchors.add(anchor);
				return anchor;
			},
			/**
			* With circular references, the source node is only resolved after all
			* of its child nodes are. This is why anchors are set only after all of
			* the nodes have been created.
			*/
			setAnchors: () => {
				for (const source of aliasObjects) {
					const ref = sourceObjects.get(source);
					if (typeof ref === "object" && ref.anchor && (isScalar(ref.node) || isCollection(ref.node))) ref.node.anchor = ref.anchor;
					else {
						const error = /* @__PURE__ */ new Error("Failed to resolve repeated object (this should not happen)");
						error.source = source;
						throw error;
					}
				}
			},
			sourceObjects
		};
	}
	//#endregion
	//#region node_modules/yaml/browser/dist/doc/applyReviver.js
	/**
	* Applies the JSON.parse reviver algorithm as defined in the ECMA-262 spec,
	* in section 24.5.1.1 "Runtime Semantics: InternalizeJSONProperty" of the
	* 2021 edition: https://tc39.es/ecma262/#sec-json.parse
	*
	* Includes extensions for handling Map and Set objects.
	*/
	function applyReviver(reviver, obj, key, val) {
		if (val && typeof val === "object") {
			if (Array.isArray(val)) for (let i = 0, len = val.length; i < len; ++i) {
				const v0 = val[i];
				const v1 = applyReviver(reviver, val, String(i), v0);
				if (v1 === void 0) delete val[i];
				else if (v1 !== v0) val[i] = v1;
			}
			else if (val instanceof Map) for (const k of Array.from(val.keys())) {
				const v0 = val.get(k);
				const v1 = applyReviver(reviver, val, k, v0);
				if (v1 === void 0) val.delete(k);
				else if (v1 !== v0) val.set(k, v1);
			}
			else if (val instanceof Set) for (const v0 of Array.from(val)) {
				const v1 = applyReviver(reviver, val, v0, v0);
				if (v1 === void 0) val.delete(v0);
				else if (v1 !== v0) {
					val.delete(v0);
					val.add(v1);
				}
			}
			else for (const [k, v0] of Object.entries(val)) {
				const v1 = applyReviver(reviver, val, k, v0);
				if (v1 === void 0) delete val[k];
				else if (v1 !== v0) val[k] = v1;
			}
		}
		return reviver.call(obj, key, val);
	}
	//#endregion
	//#region node_modules/yaml/browser/dist/nodes/toJS.js
	/**
	* Recursively convert any node or its contents to native JavaScript
	*
	* @param value - The input value
	* @param arg - If `value` defines a `toJSON()` method, use this
	*   as its first argument
	* @param ctx - Conversion context, originally set in Document#toJS(). If
	*   `{ keep: true }` is not set, output should be suitable for JSON
	*   stringification.
	*/
	function toJS(value, arg, ctx) {
		if (Array.isArray(value)) return value.map((v, i) => toJS(v, String(i), ctx));
		if (value && typeof value.toJSON === "function") {
			if (!ctx || !hasAnchor(value)) return value.toJSON(arg, ctx);
			const data = {
				aliasCount: 0,
				count: 1,
				res: void 0
			};
			ctx.anchors.set(value, data);
			ctx.onCreate = (res) => {
				data.res = res;
				delete ctx.onCreate;
			};
			const res = value.toJSON(arg, ctx);
			if (ctx.onCreate) ctx.onCreate(res);
			return res;
		}
		if (typeof value === "bigint" && !ctx?.keep) return Number(value);
		return value;
	}
	//#endregion
	//#region node_modules/yaml/browser/dist/nodes/Node.js
	var NodeBase = class {
		constructor(type) {
			Object.defineProperty(this, NODE_TYPE, { value: type });
		}
		/** Create a copy of this node.  */
		clone() {
			const copy = Object.create(Object.getPrototypeOf(this), Object.getOwnPropertyDescriptors(this));
			if (this.range) copy.range = this.range.slice();
			return copy;
		}
		/** A plain JavaScript representation of this node. */
		toJS(doc, { mapAsMap, maxAliasCount, onAnchor, reviver } = {}) {
			if (!isDocument(doc)) throw new TypeError("A document argument is required");
			const ctx = {
				anchors: /* @__PURE__ */ new Map(),
				doc,
				keep: true,
				mapAsMap: mapAsMap === true,
				mapKeyWarned: false,
				maxAliasCount: typeof maxAliasCount === "number" ? maxAliasCount : 100
			};
			const res = toJS(this, "", ctx);
			if (typeof onAnchor === "function") for (const { count, res } of ctx.anchors.values()) onAnchor(res, count);
			return typeof reviver === "function" ? applyReviver(reviver, { "": res }, "", res) : res;
		}
	};
	//#endregion
	//#region node_modules/yaml/browser/dist/nodes/Alias.js
	var Alias = class extends NodeBase {
		constructor(source) {
			super(ALIAS);
			this.source = source;
			Object.defineProperty(this, "tag", { set() {
				throw new Error("Alias nodes cannot have tags");
			} });
		}
		/**
		* Resolve the value of this alias within `doc`, finding the last
		* instance of the `source` anchor before this node.
		*/
		resolve(doc, ctx) {
			if (ctx?.maxAliasCount === 0) throw new ReferenceError("Alias resolution is disabled");
			let nodes;
			if (ctx?.aliasResolveCache) nodes = ctx.aliasResolveCache;
			else {
				nodes = [];
				visit$1(doc, { Node: (_key, node) => {
					if (isAlias(node) || hasAnchor(node)) nodes.push(node);
				} });
				if (ctx) ctx.aliasResolveCache = nodes;
			}
			let found = void 0;
			for (const node of nodes) {
				if (node === this) break;
				if (node.anchor === this.source) found = node;
			}
			if (found && ctx) {
				const { anchors, doc, maxAliasCount } = ctx;
				let data = anchors.get(found);
				if (!data) {
					toJS(found, null, ctx);
					data = anchors.get(found);
				}
				/* istanbul ignore if */
				if (data?.res === void 0) throw new ReferenceError("This should not happen: Alias anchor was not resolved?");
				if (maxAliasCount >= 0) {
					data.count += 1;
					if (data.aliasCount === 0) data.aliasCount = getAliasCount(doc, found, anchors);
					if (data.count * data.aliasCount > maxAliasCount) throw new ReferenceError("Excessive alias count indicates a resource exhaustion attack");
				}
			}
			return found;
		}
		toJSON(_arg, ctx) {
			if (!ctx) return { source: this.source };
			const source = this.resolve(ctx.doc, ctx);
			if (!source) {
				const msg = `Unresolved alias (the anchor must be set before the alias): ${this.source}`;
				throw new ReferenceError(msg);
			}
			return ctx.anchors.get(source).res;
		}
		toString(ctx, _onComment, _onChompKeep) {
			const src = `*${this.source}`;
			if (ctx) {
				anchorIsValid(this.source);
				if (ctx.options.verifyAliasOrder && !ctx.anchors.has(this.source)) {
					const msg = `Unresolved alias (the anchor must be set before the alias): ${this.source}`;
					throw new Error(msg);
				}
				if (ctx.implicitKey) return `${src} `;
			}
			return src;
		}
	};
	function getAliasCount(doc, node, anchors) {
		if (isAlias(node)) {
			const source = node.resolve(doc);
			const anchor = anchors && source && anchors.get(source);
			return anchor ? anchor.count * anchor.aliasCount : 0;
		} else if (isCollection(node)) {
			let count = 0;
			for (const item of node.items) {
				const c = getAliasCount(doc, item, anchors);
				if (c > count) count = c;
			}
			return count;
		} else if (isPair(node)) {
			const kc = getAliasCount(doc, node.key, anchors);
			const vc = getAliasCount(doc, node.value, anchors);
			return Math.max(kc, vc);
		}
		return 1;
	}
	//#endregion
	//#region node_modules/yaml/browser/dist/nodes/Scalar.js
	const isScalarValue = (value) => !value || typeof value !== "function" && typeof value !== "object";
	var Scalar = class extends NodeBase {
		constructor(value) {
			super(SCALAR$1);
			this.value = value;
		}
		toJSON(arg, ctx) {
			return ctx?.keep ? this.value : toJS(this.value, arg, ctx);
		}
		toString() {
			return String(this.value);
		}
	};
	Scalar.BLOCK_FOLDED = "BLOCK_FOLDED";
	Scalar.BLOCK_LITERAL = "BLOCK_LITERAL";
	Scalar.PLAIN = "PLAIN";
	Scalar.QUOTE_DOUBLE = "QUOTE_DOUBLE";
	Scalar.QUOTE_SINGLE = "QUOTE_SINGLE";
	//#endregion
	//#region node_modules/yaml/browser/dist/doc/createNode.js
	const defaultTagPrefix = "tag:yaml.org,2002:";
	function findTagObject(value, tagName, tags) {
		if (tagName) {
			const match = tags.filter((t) => t.tag === tagName);
			const tagObj = match.find((t) => !t.format) ?? match[0];
			if (!tagObj) throw new Error(`Tag ${tagName} not found`);
			return tagObj;
		}
		return tags.find((t) => t.identify?.(value) && !t.format);
	}
	function createNode(value, tagName, ctx) {
		if (isDocument(value)) value = value.contents;
		if (isNode(value)) return value;
		if (isPair(value)) {
			const map = ctx.schema[MAP].createNode?.(ctx.schema, null, ctx);
			map.items.push(value);
			return map;
		}
		if (value instanceof String || value instanceof Number || value instanceof Boolean || typeof BigInt !== "undefined" && value instanceof BigInt) value = value.valueOf();
		const { aliasDuplicateObjects, onAnchor, onTagObj, schema, sourceObjects } = ctx;
		let ref = void 0;
		if (aliasDuplicateObjects && value && typeof value === "object") {
			ref = sourceObjects.get(value);
			if (ref) {
				ref.anchor ?? (ref.anchor = onAnchor(value));
				return new Alias(ref.anchor);
			} else {
				ref = {
					anchor: null,
					node: null
				};
				sourceObjects.set(value, ref);
			}
		}
		if (tagName?.startsWith("!!")) tagName = defaultTagPrefix + tagName.slice(2);
		let tagObj = findTagObject(value, tagName, schema.tags);
		if (!tagObj) {
			if (value && typeof value.toJSON === "function") value = value.toJSON();
			if (!value || typeof value !== "object") {
				const node = new Scalar(value);
				if (ref) ref.node = node;
				return node;
			}
			tagObj = value instanceof Map ? schema[MAP] : Symbol.iterator in Object(value) ? schema[SEQ] : schema[MAP];
		}
		if (onTagObj) {
			onTagObj(tagObj);
			delete ctx.onTagObj;
		}
		const node = tagObj?.createNode ? tagObj.createNode(ctx.schema, value, ctx) : typeof tagObj?.nodeClass?.from === "function" ? tagObj.nodeClass.from(ctx.schema, value, ctx) : new Scalar(value);
		if (tagName) node.tag = tagName;
		else if (!tagObj.default) node.tag = tagObj.tag;
		if (ref) ref.node = node;
		return node;
	}
	//#endregion
	//#region node_modules/yaml/browser/dist/nodes/Collection.js
	function collectionFromPath(schema, path, value) {
		let v = value;
		for (let i = path.length - 1; i >= 0; --i) {
			const k = path[i];
			if (typeof k === "number" && Number.isInteger(k) && k >= 0) {
				const a = [];
				a[k] = v;
				v = a;
			} else v = /* @__PURE__ */ new Map([[k, v]]);
		}
		return createNode(v, void 0, {
			aliasDuplicateObjects: false,
			keepUndefined: false,
			onAnchor: () => {
				throw new Error("This should not happen, please report a bug.");
			},
			schema,
			sourceObjects: /* @__PURE__ */ new Map()
		});
	}
	const isEmptyPath = (path) => path == null || typeof path === "object" && !!path[Symbol.iterator]().next().done;
	var Collection = class extends NodeBase {
		constructor(type, schema) {
			super(type);
			Object.defineProperty(this, "schema", {
				value: schema,
				configurable: true,
				enumerable: false,
				writable: true
			});
		}
		/**
		* Create a copy of this collection.
		*
		* @param schema - If defined, overwrites the original's schema
		*/
		clone(schema) {
			const copy = Object.create(Object.getPrototypeOf(this), Object.getOwnPropertyDescriptors(this));
			if (schema) copy.schema = schema;
			copy.items = copy.items.map((it) => isNode(it) || isPair(it) ? it.clone(schema) : it);
			if (this.range) copy.range = this.range.slice();
			return copy;
		}
		/**
		* Adds a value to the collection. For `!!map` and `!!omap` the value must
		* be a Pair instance or a `{ key, value }` object, which may not have a key
		* that already exists in the map.
		*/
		addIn(path, value) {
			if (isEmptyPath(path)) this.add(value);
			else {
				const [key, ...rest] = path;
				const node = this.get(key, true);
				if (isCollection(node)) node.addIn(rest, value);
				else if (node === void 0 && this.schema) this.set(key, collectionFromPath(this.schema, rest, value));
				else throw new Error(`Expected YAML collection at ${key}. Remaining path: ${rest}`);
			}
		}
		/**
		* Removes a value from the collection.
		* @returns `true` if the item was found and removed.
		*/
		deleteIn(path) {
			const [key, ...rest] = path;
			if (rest.length === 0) return this.delete(key);
			const node = this.get(key, true);
			if (isCollection(node)) return node.deleteIn(rest);
			else throw new Error(`Expected YAML collection at ${key}. Remaining path: ${rest}`);
		}
		/**
		* Returns item at `key`, or `undefined` if not found. By default unwraps
		* scalar values from their surrounding node; to disable set `keepScalar` to
		* `true` (collections are always returned intact).
		*/
		getIn(path, keepScalar) {
			const [key, ...rest] = path;
			const node = this.get(key, true);
			if (rest.length === 0) return !keepScalar && isScalar(node) ? node.value : node;
			else return isCollection(node) ? node.getIn(rest, keepScalar) : void 0;
		}
		hasAllNullValues(allowScalar) {
			return this.items.every((node) => {
				if (!isPair(node)) return false;
				const n = node.value;
				return n == null || allowScalar && isScalar(n) && n.value == null && !n.commentBefore && !n.comment && !n.tag;
			});
		}
		/**
		* Checks if the collection includes a value with the key `key`.
		*/
		hasIn(path) {
			const [key, ...rest] = path;
			if (rest.length === 0) return this.has(key);
			const node = this.get(key, true);
			return isCollection(node) ? node.hasIn(rest) : false;
		}
		/**
		* Sets a value in this collection. For `!!set`, `value` needs to be a
		* boolean to add/remove the item from the set.
		*/
		setIn(path, value) {
			const [key, ...rest] = path;
			if (rest.length === 0) this.set(key, value);
			else {
				const node = this.get(key, true);
				if (isCollection(node)) node.setIn(rest, value);
				else if (node === void 0 && this.schema) this.set(key, collectionFromPath(this.schema, rest, value));
				else throw new Error(`Expected YAML collection at ${key}. Remaining path: ${rest}`);
			}
		}
	};
	//#endregion
	//#region node_modules/yaml/browser/dist/stringify/stringifyComment.js
	/**
	* Stringifies a comment.
	*
	* Empty comment lines are left empty,
	* lines consisting of a single space are replaced by `#`,
	* and all other lines are prefixed with a `#`.
	*/
	const stringifyComment = (str) => str.replace(/^(?!$)(?: $)?/gm, "#");
	function indentComment(comment, indent) {
		if (/^\n+$/.test(comment)) return comment.substring(1);
		return indent ? comment.replace(/^(?! *$)/gm, indent) : comment;
	}
	const lineComment = (str, indent, comment) => str.endsWith("\n") ? indentComment(comment, indent) : comment.includes("\n") ? "\n" + indentComment(comment, indent) : (str.endsWith(" ") ? "" : " ") + comment;
	//#endregion
	//#region node_modules/yaml/browser/dist/stringify/foldFlowLines.js
	const FOLD_FLOW = "flow";
	const FOLD_BLOCK = "block";
	const FOLD_QUOTED = "quoted";
	/**
	* Tries to keep input at up to `lineWidth` characters, splitting only on spaces
	* not followed by newlines or spaces unless `mode` is `'quoted'`. Lines are
	* terminated with `\n` and started with `indent`.
	*/
	function foldFlowLines(text, indent, mode = "flow", { indentAtStart, lineWidth = 80, minContentWidth = 20, onFold, onOverflow } = {}) {
		if (!lineWidth || lineWidth < 0) return text;
		if (lineWidth < minContentWidth) minContentWidth = 0;
		const endStep = Math.max(1 + minContentWidth, 1 + lineWidth - indent.length);
		if (text.length <= endStep) return text;
		const folds = [];
		const escapedFolds = {};
		let end = lineWidth - indent.length;
		if (typeof indentAtStart === "number") {
			if (indentAtStart > lineWidth - Math.max(2, minContentWidth)) folds.push(0);
			else end = lineWidth - indentAtStart;
		}
		let split = void 0;
		let prev = void 0;
		let overflow = false;
		let i = -1;
		let escStart = -1;
		let escEnd = -1;
		if (mode === "block") {
			i = consumeMoreIndentedLines(text, i, indent.length);
			if (i !== -1) end = i + endStep;
		}
		for (let ch; ch = text[i += 1];) {
			if (mode === "quoted" && ch === "\\") {
				escStart = i;
				switch (text[i + 1]) {
					case "x":
						i += 3;
						break;
					case "u":
						i += 5;
						break;
					case "U":
						i += 9;
						break;
					default: i += 1;
				}
				escEnd = i;
			}
			if (ch === "\n") {
				if (mode === "block") i = consumeMoreIndentedLines(text, i, indent.length);
				end = i + indent.length + endStep;
				split = void 0;
			} else {
				if (ch === " " && prev && prev !== " " && prev !== "\n" && prev !== "	") {
					const next = text[i + 1];
					if (next && next !== " " && next !== "\n" && next !== "	") split = i;
				}
				if (i >= end) {
					if (split) {
						folds.push(split);
						end = split + endStep;
						split = void 0;
					} else if (mode === "quoted") {
						while (prev === " " || prev === "	") {
							prev = ch;
							ch = text[i += 1];
							overflow = true;
						}
						const j = i > escEnd + 1 ? i - 2 : escStart - 1;
						if (escapedFolds[j]) return text;
						folds.push(j);
						escapedFolds[j] = true;
						end = j + endStep;
						split = void 0;
					} else overflow = true;
				}
			}
			prev = ch;
		}
		if (overflow && onOverflow) onOverflow();
		if (folds.length === 0) return text;
		if (onFold) onFold();
		let res = text.slice(0, folds[0]);
		for (let i = 0; i < folds.length; ++i) {
			const fold = folds[i];
			const end = folds[i + 1] || text.length;
			if (fold === 0) res = `\n${indent}${text.slice(0, end)}`;
			else {
				if (mode === "quoted" && escapedFolds[fold]) res += `${text[fold]}\\`;
				res += `\n${indent}${text.slice(fold + 1, end)}`;
			}
		}
		return res;
	}
	/**
	* Presumes `i + 1` is at the start of a line
	* @returns index of last newline in more-indented block
	*/
	function consumeMoreIndentedLines(text, i, indent) {
		let end = i;
		let start = i + 1;
		let ch = text[start];
		while (ch === " " || ch === "	") if (i < start + indent) ch = text[++i];
		else {
			do
				ch = text[++i];
			while (ch && ch !== "\n");
			end = i;
			start = i + 1;
			ch = text[start];
		}
		return end;
	}
	//#endregion
	//#region node_modules/yaml/browser/dist/stringify/stringifyString.js
	const getFoldOptions = (ctx, isBlock) => ({
		indentAtStart: isBlock ? ctx.indent.length : ctx.indentAtStart,
		lineWidth: ctx.options.lineWidth,
		minContentWidth: ctx.options.minContentWidth
	});
	const containsDocumentMarker = (str) => /^(%|---|\.\.\.)/m.test(str);
	function lineLengthOverLimit(str, lineWidth, indentLength) {
		if (!lineWidth || lineWidth < 0) return false;
		const limit = lineWidth - indentLength;
		const strLen = str.length;
		if (strLen <= limit) return false;
		for (let i = 0, start = 0; i < strLen; ++i) if (str[i] === "\n") {
			if (i - start > limit) return true;
			start = i + 1;
			if (strLen - start <= limit) return false;
		}
		return true;
	}
	function doubleQuotedString(value, ctx) {
		const json = JSON.stringify(value);
		if (ctx.options.doubleQuotedAsJSON) return json;
		const { implicitKey } = ctx;
		const minMultiLineLength = ctx.options.doubleQuotedMinMultiLineLength;
		const indent = ctx.indent || (containsDocumentMarker(value) ? "  " : "");
		let str = "";
		let start = 0;
		for (let i = 0, ch = json[i]; ch; ch = json[++i]) {
			if (ch === " " && json[i + 1] === "\\" && json[i + 2] === "n") {
				str += json.slice(start, i) + "\\ ";
				i += 1;
				start = i;
				ch = "\\";
			}
			if (ch === "\\") switch (json[i + 1]) {
				case "u":
					{
						str += json.slice(start, i);
						const code = json.substr(i + 2, 4);
						switch (code) {
							case "0000":
								str += "\\0";
								break;
							case "0007":
								str += "\\a";
								break;
							case "000b":
								str += "\\v";
								break;
							case "001b":
								str += "\\e";
								break;
							case "0085":
								str += "\\N";
								break;
							case "00a0":
								str += "\\_";
								break;
							case "2028":
								str += "\\L";
								break;
							case "2029":
								str += "\\P";
								break;
							default: if (code.substr(0, 2) === "00") str += "\\x" + code.substr(2);
							else str += json.substr(i, 6);
						}
						i += 5;
						start = i + 1;
					}
					break;
				case "n":
					if (implicitKey || json[i + 2] === "\"" || json.length < minMultiLineLength) i += 1;
					else {
						str += json.slice(start, i) + "\n\n";
						while (json[i + 2] === "\\" && json[i + 3] === "n" && json[i + 4] !== "\"") {
							str += "\n";
							i += 2;
						}
						str += indent;
						if (json[i + 2] === " ") str += "\\";
						i += 1;
						start = i + 1;
					}
					break;
				default: i += 1;
			}
		}
		str = start ? str + json.slice(start) : json;
		return implicitKey ? str : foldFlowLines(str, indent, FOLD_QUOTED, getFoldOptions(ctx, false));
	}
	function singleQuotedString(value, ctx) {
		if (ctx.options.singleQuote === false || ctx.implicitKey && value.includes("\n") || /[ \t]\n|\n[ \t]/.test(value)) return doubleQuotedString(value, ctx);
		const indent = ctx.indent || (containsDocumentMarker(value) ? "  " : "");
		const res = "'" + value.replace(/'/g, "''").replace(/\n+/g, `$&\n${indent}`) + "'";
		return ctx.implicitKey ? res : foldFlowLines(res, indent, FOLD_FLOW, getFoldOptions(ctx, false));
	}
	function quotedString(value, ctx) {
		const { singleQuote } = ctx.options;
		let qs;
		if (singleQuote === false) qs = doubleQuotedString;
		else {
			const hasDouble = value.includes("\"");
			const hasSingle = value.includes("'");
			if (hasDouble && !hasSingle) qs = singleQuotedString;
			else if (hasSingle && !hasDouble) qs = doubleQuotedString;
			else qs = singleQuote ? singleQuotedString : doubleQuotedString;
		}
		return qs(value, ctx);
	}
	let blockEndNewlines;
	try {
		blockEndNewlines = new RegExp("(^|(?<!\n))\n+(?!\n|$)", "g");
	} catch {
		blockEndNewlines = /\n+(?!\n|$)/g;
	}
	function blockString({ comment, type, value }, ctx, onComment, onChompKeep) {
		const { blockQuote, commentString, lineWidth } = ctx.options;
		if (!blockQuote || /\n[\t ]+$/.test(value)) return quotedString(value, ctx);
		const indent = ctx.indent || (ctx.forceBlockIndent || containsDocumentMarker(value) ? "  " : "");
		const literal = blockQuote === "literal" ? true : blockQuote === "folded" || type === Scalar.BLOCK_FOLDED ? false : type === Scalar.BLOCK_LITERAL ? true : !lineLengthOverLimit(value, lineWidth, indent.length);
		if (!value) return literal ? "|\n" : ">\n";
		let chomp;
		let endStart;
		for (endStart = value.length; endStart > 0; --endStart) {
			const ch = value[endStart - 1];
			if (ch !== "\n" && ch !== "	" && ch !== " ") break;
		}
		let end = value.substring(endStart);
		const endNlPos = end.indexOf("\n");
		if (endNlPos === -1) chomp = "-";
		else if (value === end || endNlPos !== end.length - 1) {
			chomp = "+";
			if (onChompKeep) onChompKeep();
		} else chomp = "";
		if (end) {
			value = value.slice(0, -end.length);
			if (end[end.length - 1] === "\n") end = end.slice(0, -1);
			end = end.replace(blockEndNewlines, `$&${indent}`);
		}
		let startWithSpace = false;
		let startEnd;
		let startNlPos = -1;
		for (startEnd = 0; startEnd < value.length; ++startEnd) {
			const ch = value[startEnd];
			if (ch === " ") startWithSpace = true;
			else if (ch === "\n") startNlPos = startEnd;
			else break;
		}
		let start = value.substring(0, startNlPos < startEnd ? startNlPos + 1 : startEnd);
		if (start) {
			value = value.substring(start.length);
			start = start.replace(/\n+/g, `$&${indent}`);
		}
		let header = (startWithSpace ? indent ? "2" : "1" : "") + chomp;
		if (comment) {
			header += " " + commentString(comment.replace(/ ?[\r\n]+/g, " "));
			if (onComment) onComment();
		}
		if (!literal) {
			const foldedValue = value.replace(/\n+/g, "\n$&").replace(/(?:^|\n)([\t ].*)(?:([\n\t ]*)\n(?![\n\t ]))?/g, "$1$2").replace(/\n+/g, `$&${indent}`);
			let literalFallback = false;
			const foldOptions = getFoldOptions(ctx, true);
			if (blockQuote !== "folded" && type !== Scalar.BLOCK_FOLDED) foldOptions.onOverflow = () => {
				literalFallback = true;
			};
			const body = foldFlowLines(`${start}${foldedValue}${end}`, indent, FOLD_BLOCK, foldOptions);
			if (!literalFallback) return `>${header}\n${indent}${body}`;
		}
		value = value.replace(/\n+/g, `$&${indent}`);
		return `|${header}\n${indent}${start}${value}${end}`;
	}
	function plainString(item, ctx, onComment, onChompKeep) {
		const { type, value } = item;
		const { actualString, implicitKey, indent, indentStep, inFlow } = ctx;
		if (implicitKey && value.includes("\n") || inFlow && /[[\]{},]/.test(value)) return quotedString(value, ctx);
		if (/^[\n\t ,[\]{}#&*!|>'"%@`]|^[?-]$|^[?-][ \t]|[\n:][ \t]|[ \t]\n|[\n\t ]#|[\n\t :]$/.test(value)) return implicitKey || inFlow || !value.includes("\n") ? quotedString(value, ctx) : blockString(item, ctx, onComment, onChompKeep);
		if (!implicitKey && !inFlow && type !== Scalar.PLAIN && value.includes("\n")) return blockString(item, ctx, onComment, onChompKeep);
		if (containsDocumentMarker(value)) {
			if (indent === "") {
				ctx.forceBlockIndent = true;
				return blockString(item, ctx, onComment, onChompKeep);
			} else if (implicitKey && indent === indentStep) return quotedString(value, ctx);
		}
		const str = value.replace(/\n+/g, `$&\n${indent}`);
		if (actualString) {
			const test = (tag) => tag.default && tag.tag !== "tag:yaml.org,2002:str" && tag.test?.test(str);
			const { compat, tags } = ctx.doc.schema;
			if (tags.some(test) || compat?.some(test)) return quotedString(value, ctx);
		}
		return implicitKey ? str : foldFlowLines(str, indent, FOLD_FLOW, getFoldOptions(ctx, false));
	}
	function stringifyString(item, ctx, onComment, onChompKeep) {
		const { implicitKey, inFlow } = ctx;
		const ss = typeof item.value === "string" ? item : Object.assign({}, item, { value: String(item.value) });
		let { type } = item;
		if (type !== Scalar.QUOTE_DOUBLE) {
			if (/[\x00-\x08\x0b-\x1f\x7f-\x9f\u{D800}-\u{DFFF}]/u.test(ss.value)) type = Scalar.QUOTE_DOUBLE;
		}
		const _stringify = (_type) => {
			switch (_type) {
				case Scalar.BLOCK_FOLDED:
				case Scalar.BLOCK_LITERAL: return implicitKey || inFlow ? quotedString(ss.value, ctx) : blockString(ss, ctx, onComment, onChompKeep);
				case Scalar.QUOTE_DOUBLE: return doubleQuotedString(ss.value, ctx);
				case Scalar.QUOTE_SINGLE: return singleQuotedString(ss.value, ctx);
				case Scalar.PLAIN: return plainString(ss, ctx, onComment, onChompKeep);
				default: return null;
			}
		};
		let res = _stringify(type);
		if (res === null) {
			const { defaultKeyType, defaultStringType } = ctx.options;
			const t = implicitKey && defaultKeyType || defaultStringType;
			res = _stringify(t);
			if (res === null) throw new Error(`Unsupported default string type ${t}`);
		}
		return res;
	}
	//#endregion
	//#region node_modules/yaml/browser/dist/stringify/stringify.js
	function createStringifyContext(doc, options) {
		const opt = Object.assign({
			blockQuote: true,
			commentString: stringifyComment,
			defaultKeyType: null,
			defaultStringType: "PLAIN",
			directives: null,
			doubleQuotedAsJSON: false,
			doubleQuotedMinMultiLineLength: 40,
			falseStr: "false",
			flowCollectionPadding: true,
			indentSeq: true,
			lineWidth: 80,
			minContentWidth: 20,
			nullStr: "null",
			simpleKeys: false,
			singleQuote: null,
			trailingComma: false,
			trueStr: "true",
			verifyAliasOrder: true
		}, doc.schema.toStringOptions, options);
		let inFlow;
		switch (opt.collectionStyle) {
			case "block":
				inFlow = false;
				break;
			case "flow":
				inFlow = true;
				break;
			default: inFlow = null;
		}
		return {
			anchors: /* @__PURE__ */ new Set(),
			doc,
			flowCollectionPadding: opt.flowCollectionPadding ? " " : "",
			indent: "",
			indentStep: typeof opt.indent === "number" ? " ".repeat(opt.indent) : "  ",
			inFlow,
			options: opt
		};
	}
	function getTagObject(tags, item) {
		if (item.tag) {
			const match = tags.filter((t) => t.tag === item.tag);
			if (match.length > 0) return match.find((t) => t.format === item.format) ?? match[0];
		}
		let tagObj = void 0;
		let obj;
		if (isScalar(item)) {
			obj = item.value;
			let match = tags.filter((t) => t.identify?.(obj));
			if (match.length > 1) {
				const testMatch = match.filter((t) => t.test);
				if (testMatch.length > 0) match = testMatch;
			}
			tagObj = match.find((t) => t.format === item.format) ?? match.find((t) => !t.format);
		} else {
			obj = item;
			tagObj = tags.find((t) => t.nodeClass && obj instanceof t.nodeClass);
		}
		if (!tagObj) {
			const name = obj?.constructor?.name ?? (obj === null ? "null" : typeof obj);
			throw new Error(`Tag not resolved for ${name} value`);
		}
		return tagObj;
	}
	function stringifyProps(node, tagObj, { anchors, doc }) {
		if (!doc.directives) return "";
		const props = [];
		const anchor = (isScalar(node) || isCollection(node)) && node.anchor;
		if (anchor && anchorIsValid(anchor)) {
			anchors.add(anchor);
			props.push(`&${anchor}`);
		}
		const tag = node.tag ?? (tagObj.default ? null : tagObj.tag);
		if (tag) props.push(doc.directives.tagString(tag));
		return props.join(" ");
	}
	function stringify(item, ctx, onComment, onChompKeep) {
		if (isPair(item)) return item.toString(ctx, onComment, onChompKeep);
		if (isAlias(item)) {
			if (ctx.doc.directives) return item.toString(ctx);
			if (ctx.resolvedAliases?.has(item)) throw new TypeError(`Cannot stringify circular structure without alias nodes`);
			else {
				if (ctx.resolvedAliases) ctx.resolvedAliases.add(item);
				else ctx.resolvedAliases = /* @__PURE__ */ new Set([item]);
				item = item.resolve(ctx.doc);
			}
		}
		let tagObj = void 0;
		const node = isNode(item) ? item : ctx.doc.createNode(item, { onTagObj: (o) => tagObj = o });
		tagObj ?? (tagObj = getTagObject(ctx.doc.schema.tags, node));
		const props = stringifyProps(node, tagObj, ctx);
		if (props.length > 0) ctx.indentAtStart = (ctx.indentAtStart ?? 0) + props.length + 1;
		const str = typeof tagObj.stringify === "function" ? tagObj.stringify(node, ctx, onComment, onChompKeep) : isScalar(node) ? stringifyString(node, ctx, onComment, onChompKeep) : node.toString(ctx, onComment, onChompKeep);
		if (!props) return str;
		return isScalar(node) || str[0] === "{" || str[0] === "[" ? `${props} ${str}` : `${props}\n${ctx.indent}${str}`;
	}
	//#endregion
	//#region node_modules/yaml/browser/dist/stringify/stringifyPair.js
	function stringifyPair({ key, value }, ctx, onComment, onChompKeep) {
		const { allNullValues, doc, indent, indentStep, options: { commentString, indentSeq, simpleKeys } } = ctx;
		let keyComment = isNode(key) && key.comment || null;
		if (simpleKeys) {
			if (keyComment) throw new Error("With simple keys, key nodes cannot have comments");
			if (isCollection(key) || !isNode(key) && typeof key === "object") throw new Error("With simple keys, collection cannot be used as a key value");
		}
		let explicitKey = !simpleKeys && (!key || keyComment && value == null && !ctx.inFlow || isCollection(key) || (isScalar(key) ? key.type === Scalar.BLOCK_FOLDED || key.type === Scalar.BLOCK_LITERAL : typeof key === "object"));
		ctx = Object.assign({}, ctx, {
			allNullValues: false,
			implicitKey: !explicitKey && (simpleKeys || !allNullValues),
			indent: indent + indentStep
		});
		let keyCommentDone = false;
		let chompKeep = false;
		let str = stringify(key, ctx, () => keyCommentDone = true, () => chompKeep = true);
		if (!explicitKey && !ctx.inFlow && str.length > 1024) {
			if (simpleKeys) throw new Error("With simple keys, single line scalar must not span more than 1024 characters");
			explicitKey = true;
		}
		if (ctx.inFlow) {
			if (allNullValues || value == null) {
				if (keyCommentDone && onComment) onComment();
				return str === "" ? "?" : explicitKey ? `? ${str}` : str;
			}
		} else if (allNullValues && !simpleKeys || value == null && explicitKey) {
			str = `? ${str}`;
			if (keyComment && !keyCommentDone) str += lineComment(str, ctx.indent, commentString(keyComment));
			else if (chompKeep && onChompKeep) onChompKeep();
			return str;
		}
		if (keyCommentDone) keyComment = null;
		if (explicitKey) {
			if (keyComment) str += lineComment(str, ctx.indent, commentString(keyComment));
			str = `? ${str}\n${indent}:`;
		} else {
			str = `${str}:`;
			if (keyComment) str += lineComment(str, ctx.indent, commentString(keyComment));
		}
		let vsb, vcb, valueComment;
		if (isNode(value)) {
			vsb = !!value.spaceBefore;
			vcb = value.commentBefore;
			valueComment = value.comment;
		} else {
			vsb = false;
			vcb = null;
			valueComment = null;
			if (value && typeof value === "object") value = doc.createNode(value);
		}
		ctx.implicitKey = false;
		if (!explicitKey && !keyComment && isScalar(value)) ctx.indentAtStart = str.length + 1;
		chompKeep = false;
		if (!indentSeq && indentStep.length >= 2 && !ctx.inFlow && !explicitKey && isSeq(value) && !value.flow && !value.tag && !value.anchor) ctx.indent = ctx.indent.substring(2);
		let valueCommentDone = false;
		const valueStr = stringify(value, ctx, () => valueCommentDone = true, () => chompKeep = true);
		let ws = " ";
		if (keyComment || vsb || vcb) {
			ws = vsb ? "\n" : "";
			if (vcb) {
				const cs = commentString(vcb);
				ws += `\n${indentComment(cs, ctx.indent)}`;
			}
			if (valueStr === "" && !ctx.inFlow) {
				if (ws === "\n" && valueComment) ws = "\n\n";
			} else ws += `\n${ctx.indent}`;
		} else if (!explicitKey && isCollection(value)) {
			const vs0 = valueStr[0];
			const nl0 = valueStr.indexOf("\n");
			const hasNewline = nl0 !== -1;
			const flow = ctx.inFlow ?? value.flow ?? value.items.length === 0;
			if (hasNewline || !flow) {
				let hasPropsLine = false;
				if (hasNewline && (vs0 === "&" || vs0 === "!")) {
					let sp0 = valueStr.indexOf(" ");
					if (vs0 === "&" && sp0 !== -1 && sp0 < nl0 && valueStr[sp0 + 1] === "!") sp0 = valueStr.indexOf(" ", sp0 + 1);
					if (sp0 === -1 || nl0 < sp0) hasPropsLine = true;
				}
				if (!hasPropsLine) ws = `\n${ctx.indent}`;
			}
		} else if (valueStr === "" || valueStr[0] === "\n") ws = "";
		str += ws + valueStr;
		if (ctx.inFlow) {
			if (valueCommentDone && onComment) onComment();
		} else if (valueComment && !valueCommentDone) str += lineComment(str, ctx.indent, commentString(valueComment));
		else if (chompKeep && onChompKeep) onChompKeep();
		return str;
	}
	//#endregion
	//#region node_modules/yaml/browser/dist/log.js
	function warn(logLevel, warning) {
		if (logLevel === "debug" || logLevel === "warn") console.warn(warning);
	}
	//#endregion
	//#region node_modules/yaml/browser/dist/schema/yaml-1.1/merge.js
	const MERGE_KEY = "<<";
	const merge = {
		identify: (value) => value === MERGE_KEY || typeof value === "symbol" && value.description === MERGE_KEY,
		default: "key",
		tag: "tag:yaml.org,2002:merge",
		test: /^<<$/,
		resolve: () => Object.assign(new Scalar(Symbol(MERGE_KEY)), { addToJSMap: addMergeToJSMap }),
		stringify: () => MERGE_KEY
	};
	const isMergeKey = (ctx, key) => (merge.identify(key) || isScalar(key) && (!key.type || key.type === Scalar.PLAIN) && merge.identify(key.value)) && ctx?.doc.schema.tags.some((tag) => tag.tag === merge.tag && tag.default);
	function addMergeToJSMap(ctx, map, value) {
		const source = resolveAliasValue(ctx, value);
		if (isSeq(source)) for (const it of source.items) mergeValue(ctx, map, it);
		else if (Array.isArray(source)) for (const it of source) mergeValue(ctx, map, it);
		else mergeValue(ctx, map, source);
	}
	function mergeValue(ctx, map, value) {
		const source = resolveAliasValue(ctx, value);
		if (!isMap(source)) throw new Error("Merge sources must be maps or map aliases");
		const srcMap = source.toJSON(null, ctx, Map);
		for (const [key, value] of srcMap) if (map instanceof Map) {
			if (!map.has(key)) map.set(key, value);
		} else if (map instanceof Set) map.add(key);
		else if (!Object.prototype.hasOwnProperty.call(map, key)) Object.defineProperty(map, key, {
			value,
			writable: true,
			enumerable: true,
			configurable: true
		});
		return map;
	}
	function resolveAliasValue(ctx, value) {
		return ctx && isAlias(value) ? value.resolve(ctx.doc, ctx) : value;
	}
	//#endregion
	//#region node_modules/yaml/browser/dist/nodes/addPairToJSMap.js
	function addPairToJSMap(ctx, map, { key, value }) {
		if (isNode(key) && key.addToJSMap) key.addToJSMap(ctx, map, value);
		else if (isMergeKey(ctx, key)) addMergeToJSMap(ctx, map, value);
		else {
			const jsKey = toJS(key, "", ctx);
			if (map instanceof Map) map.set(jsKey, toJS(value, jsKey, ctx));
			else if (map instanceof Set) map.add(jsKey);
			else {
				const stringKey = stringifyKey(key, jsKey, ctx);
				const jsValue = toJS(value, stringKey, ctx);
				if (stringKey in map) Object.defineProperty(map, stringKey, {
					value: jsValue,
					writable: true,
					enumerable: true,
					configurable: true
				});
				else map[stringKey] = jsValue;
			}
		}
		return map;
	}
	function stringifyKey(key, jsKey, ctx) {
		if (jsKey === null) return "";
		if (typeof jsKey !== "object") return String(jsKey);
		if (isNode(key) && ctx?.doc) {
			const strCtx = createStringifyContext(ctx.doc, {});
			strCtx.anchors = /* @__PURE__ */ new Set();
			for (const node of ctx.anchors.keys()) strCtx.anchors.add(node.anchor);
			strCtx.inFlow = true;
			strCtx.inStringifyKey = true;
			const strKey = key.toString(strCtx);
			if (!ctx.mapKeyWarned) {
				let jsonStr = JSON.stringify(strKey);
				if (jsonStr.length > 40) jsonStr = jsonStr.substring(0, 36) + "...\"";
				warn(ctx.doc.options.logLevel, `Keys with collection values will be stringified due to JS Object restrictions: ${jsonStr}. Set mapAsMap: true to use object keys.`);
				ctx.mapKeyWarned = true;
			}
			return strKey;
		}
		return JSON.stringify(jsKey);
	}
	//#endregion
	//#region node_modules/yaml/browser/dist/nodes/Pair.js
	function createPair(key, value, ctx) {
		return new Pair(createNode(key, void 0, ctx), createNode(value, void 0, ctx));
	}
	var Pair = class Pair {
		constructor(key, value = null) {
			Object.defineProperty(this, NODE_TYPE, { value: PAIR });
			this.key = key;
			this.value = value;
		}
		clone(schema) {
			let { key, value } = this;
			if (isNode(key)) key = key.clone(schema);
			if (isNode(value)) value = value.clone(schema);
			return new Pair(key, value);
		}
		toJSON(_, ctx) {
			return addPairToJSMap(ctx, ctx?.mapAsMap ? /* @__PURE__ */ new Map() : {}, this);
		}
		toString(ctx, onComment, onChompKeep) {
			return ctx?.doc ? stringifyPair(this, ctx, onComment, onChompKeep) : JSON.stringify(this);
		}
	};
	//#endregion
	//#region node_modules/yaml/browser/dist/stringify/stringifyCollection.js
	function stringifyCollection(collection, ctx, options) {
		return (ctx.inFlow ?? collection.flow ? stringifyFlowCollection : stringifyBlockCollection)(collection, ctx, options);
	}
	function stringifyBlockCollection({ comment, items }, ctx, { blockItemPrefix, flowChars, itemIndent, onChompKeep, onComment }) {
		const { indent, options: { commentString } } = ctx;
		const itemCtx = Object.assign({}, ctx, {
			indent: itemIndent,
			type: null
		});
		let chompKeep = false;
		const lines = [];
		for (let i = 0; i < items.length; ++i) {
			const item = items[i];
			let comment = null;
			if (isNode(item)) {
				if (!chompKeep && item.spaceBefore) lines.push("");
				addCommentBefore(ctx, lines, item.commentBefore, chompKeep);
				if (item.comment) comment = item.comment;
			} else if (isPair(item)) {
				const ik = isNode(item.key) ? item.key : null;
				if (ik) {
					if (!chompKeep && ik.spaceBefore) lines.push("");
					addCommentBefore(ctx, lines, ik.commentBefore, chompKeep);
				}
			}
			chompKeep = false;
			let str = stringify(item, itemCtx, () => comment = null, () => chompKeep = true);
			if (comment) str += lineComment(str, itemIndent, commentString(comment));
			if (chompKeep && comment) chompKeep = false;
			lines.push(blockItemPrefix + str);
		}
		let str;
		if (lines.length === 0) str = flowChars.start + flowChars.end;
		else {
			str = lines[0];
			for (let i = 1; i < lines.length; ++i) {
				const line = lines[i];
				str += line ? `\n${indent}${line}` : "\n";
			}
		}
		if (comment) {
			str += "\n" + indentComment(commentString(comment), indent);
			if (onComment) onComment();
		} else if (chompKeep && onChompKeep) onChompKeep();
		return str;
	}
	function stringifyFlowCollection({ items }, ctx, { flowChars, itemIndent }) {
		const { indent, indentStep, flowCollectionPadding: fcPadding, options: { commentString } } = ctx;
		itemIndent += indentStep;
		const itemCtx = Object.assign({}, ctx, {
			indent: itemIndent,
			inFlow: true,
			type: null
		});
		let reqNewline = false;
		let linesAtValue = 0;
		const lines = [];
		for (let i = 0; i < items.length; ++i) {
			const item = items[i];
			let comment = null;
			if (isNode(item)) {
				if (item.spaceBefore) lines.push("");
				addCommentBefore(ctx, lines, item.commentBefore, false);
				if (item.comment) comment = item.comment;
			} else if (isPair(item)) {
				const ik = isNode(item.key) ? item.key : null;
				if (ik) {
					if (ik.spaceBefore) lines.push("");
					addCommentBefore(ctx, lines, ik.commentBefore, false);
					if (ik.comment) reqNewline = true;
				}
				const iv = isNode(item.value) ? item.value : null;
				if (iv) {
					if (iv.comment) comment = iv.comment;
					if (iv.commentBefore) reqNewline = true;
				} else if (item.value == null && ik?.comment) comment = ik.comment;
			}
			if (comment) reqNewline = true;
			let str = stringify(item, itemCtx, () => comment = null);
			reqNewline || (reqNewline = lines.length > linesAtValue || str.includes("\n"));
			if (i < items.length - 1) str += ",";
			else if (ctx.options.trailingComma) {
				if (ctx.options.lineWidth > 0) reqNewline || (reqNewline = lines.reduce((sum, line) => sum + line.length + 2, 2) + (str.length + 2) > ctx.options.lineWidth);
				if (reqNewline) str += ",";
			}
			if (comment) str += lineComment(str, itemIndent, commentString(comment));
			lines.push(str);
			linesAtValue = lines.length;
		}
		const { start, end } = flowChars;
		if (lines.length === 0) return start + end;
		else {
			if (!reqNewline) {
				const len = lines.reduce((sum, line) => sum + line.length + 2, 2);
				reqNewline = ctx.options.lineWidth > 0 && len > ctx.options.lineWidth;
			}
			if (reqNewline) {
				let str = start;
				for (const line of lines) str += line ? `\n${indentStep}${indent}${line}` : "\n";
				return `${str}\n${indent}${end}`;
			} else return `${start}${fcPadding}${lines.join(" ")}${fcPadding}${end}`;
		}
	}
	function addCommentBefore({ indent, options: { commentString } }, lines, comment, chompKeep) {
		if (comment && chompKeep) comment = comment.replace(/^\n+/, "");
		if (comment) {
			const ic = indentComment(commentString(comment), indent);
			lines.push(ic.trimStart());
		}
	}
	//#endregion
	//#region node_modules/yaml/browser/dist/nodes/YAMLMap.js
	function findPair(items, key) {
		const k = isScalar(key) ? key.value : key;
		for (const it of items) if (isPair(it)) {
			if (it.key === key || it.key === k) return it;
			if (isScalar(it.key) && it.key.value === k) return it;
		}
	}
	var YAMLMap = class extends Collection {
		static get tagName() {
			return "tag:yaml.org,2002:map";
		}
		constructor(schema) {
			super(MAP, schema);
			this.items = [];
		}
		/**
		* A generic collection parsing method that can be extended
		* to other node classes that inherit from YAMLMap
		*/
		static from(schema, obj, ctx) {
			const { keepUndefined, replacer } = ctx;
			const map = new this(schema);
			const add = (key, value) => {
				if (typeof replacer === "function") value = replacer.call(obj, key, value);
				else if (Array.isArray(replacer) && !replacer.includes(key)) return;
				if (value !== void 0 || keepUndefined) map.items.push(createPair(key, value, ctx));
			};
			if (obj instanceof Map) for (const [key, value] of obj) add(key, value);
			else if (obj && typeof obj === "object") for (const key of Object.keys(obj)) add(key, obj[key]);
			if (typeof schema.sortMapEntries === "function") map.items.sort(schema.sortMapEntries);
			return map;
		}
		/**
		* Adds a value to the collection.
		*
		* @param overwrite - If not set `true`, using a key that is already in the
		*   collection will throw. Otherwise, overwrites the previous value.
		*/
		add(pair, overwrite) {
			let _pair;
			if (isPair(pair)) _pair = pair;
			else if (!pair || typeof pair !== "object" || !("key" in pair)) _pair = new Pair(pair, pair?.value);
			else _pair = new Pair(pair.key, pair.value);
			const prev = findPair(this.items, _pair.key);
			const sortEntries = this.schema?.sortMapEntries;
			if (prev) {
				if (!overwrite) throw new Error(`Key ${_pair.key} already set`);
				if (isScalar(prev.value) && isScalarValue(_pair.value)) prev.value.value = _pair.value;
				else prev.value = _pair.value;
			} else if (sortEntries) {
				const i = this.items.findIndex((item) => sortEntries(_pair, item) < 0);
				if (i === -1) this.items.push(_pair);
				else this.items.splice(i, 0, _pair);
			} else this.items.push(_pair);
		}
		delete(key) {
			const it = findPair(this.items, key);
			if (!it) return false;
			return this.items.splice(this.items.indexOf(it), 1).length > 0;
		}
		get(key, keepScalar) {
			const node = findPair(this.items, key)?.value;
			return (!keepScalar && isScalar(node) ? node.value : node) ?? void 0;
		}
		has(key) {
			return !!findPair(this.items, key);
		}
		set(key, value) {
			this.add(new Pair(key, value), true);
		}
		/**
		* @param ctx - Conversion context, originally set in Document#toJS()
		* @param {Class} Type - If set, forces the returned collection type
		* @returns Instance of Type, Map, or Object
		*/
		toJSON(_, ctx, Type) {
			const map = Type ? new Type() : ctx?.mapAsMap ? /* @__PURE__ */ new Map() : {};
			if (ctx?.onCreate) ctx.onCreate(map);
			for (const item of this.items) addPairToJSMap(ctx, map, item);
			return map;
		}
		toString(ctx, onComment, onChompKeep) {
			if (!ctx) return JSON.stringify(this);
			for (const item of this.items) if (!isPair(item)) throw new Error(`Map items must all be pairs; found ${JSON.stringify(item)} instead`);
			if (!ctx.allNullValues && this.hasAllNullValues(false)) ctx = Object.assign({}, ctx, { allNullValues: true });
			return stringifyCollection(this, ctx, {
				blockItemPrefix: "",
				flowChars: {
					start: "{",
					end: "}"
				},
				itemIndent: ctx.indent || "",
				onChompKeep,
				onComment
			});
		}
	};
	//#endregion
	//#region node_modules/yaml/browser/dist/schema/common/map.js
	const map = {
		collection: "map",
		default: true,
		nodeClass: YAMLMap,
		tag: "tag:yaml.org,2002:map",
		resolve(map, onError) {
			if (!isMap(map)) onError("Expected a mapping for this tag");
			return map;
		},
		createNode: (schema, obj, ctx) => YAMLMap.from(schema, obj, ctx)
	};
	//#endregion
	//#region node_modules/yaml/browser/dist/nodes/YAMLSeq.js
	var YAMLSeq = class extends Collection {
		static get tagName() {
			return "tag:yaml.org,2002:seq";
		}
		constructor(schema) {
			super(SEQ, schema);
			this.items = [];
		}
		add(value) {
			this.items.push(value);
		}
		/**
		* Removes a value from the collection.
		*
		* `key` must contain a representation of an integer for this to succeed.
		* It may be wrapped in a `Scalar`.
		*
		* @returns `true` if the item was found and removed.
		*/
		delete(key) {
			const idx = asItemIndex(key);
			if (typeof idx !== "number") return false;
			return this.items.splice(idx, 1).length > 0;
		}
		get(key, keepScalar) {
			const idx = asItemIndex(key);
			if (typeof idx !== "number") return void 0;
			const it = this.items[idx];
			return !keepScalar && isScalar(it) ? it.value : it;
		}
		/**
		* Checks if the collection includes a value with the key `key`.
		*
		* `key` must contain a representation of an integer for this to succeed.
		* It may be wrapped in a `Scalar`.
		*/
		has(key) {
			const idx = asItemIndex(key);
			return typeof idx === "number" && idx < this.items.length;
		}
		/**
		* Sets a value in this collection. For `!!set`, `value` needs to be a
		* boolean to add/remove the item from the set.
		*
		* If `key` does not contain a representation of an integer, this will throw.
		* It may be wrapped in a `Scalar`.
		*/
		set(key, value) {
			const idx = asItemIndex(key);
			if (typeof idx !== "number") throw new Error(`Expected a valid index, not ${key}.`);
			const prev = this.items[idx];
			if (isScalar(prev) && isScalarValue(value)) prev.value = value;
			else this.items[idx] = value;
		}
		toJSON(_, ctx) {
			const seq = [];
			if (ctx?.onCreate) ctx.onCreate(seq);
			let i = 0;
			for (const item of this.items) seq.push(toJS(item, String(i++), ctx));
			return seq;
		}
		toString(ctx, onComment, onChompKeep) {
			if (!ctx) return JSON.stringify(this);
			return stringifyCollection(this, ctx, {
				blockItemPrefix: "- ",
				flowChars: {
					start: "[",
					end: "]"
				},
				itemIndent: (ctx.indent || "") + "  ",
				onChompKeep,
				onComment
			});
		}
		static from(schema, obj, ctx) {
			const { replacer } = ctx;
			const seq = new this(schema);
			if (obj && Symbol.iterator in Object(obj)) {
				let i = 0;
				for (let it of obj) {
					if (typeof replacer === "function") {
						const key = obj instanceof Set ? it : String(i++);
						it = replacer.call(obj, key, it);
					}
					seq.items.push(createNode(it, void 0, ctx));
				}
			}
			return seq;
		}
	};
	function asItemIndex(key) {
		let idx = isScalar(key) ? key.value : key;
		if (idx && typeof idx === "string") idx = Number(idx);
		return typeof idx === "number" && Number.isInteger(idx) && idx >= 0 ? idx : null;
	}
	//#endregion
	//#region node_modules/yaml/browser/dist/schema/common/seq.js
	const seq = {
		collection: "seq",
		default: true,
		nodeClass: YAMLSeq,
		tag: "tag:yaml.org,2002:seq",
		resolve(seq, onError) {
			if (!isSeq(seq)) onError("Expected a sequence for this tag");
			return seq;
		},
		createNode: (schema, obj, ctx) => YAMLSeq.from(schema, obj, ctx)
	};
	//#endregion
	//#region node_modules/yaml/browser/dist/schema/common/string.js
	const string = {
		identify: (value) => typeof value === "string",
		default: true,
		tag: "tag:yaml.org,2002:str",
		resolve: (str) => str,
		stringify(item, ctx, onComment, onChompKeep) {
			ctx = Object.assign({ actualString: true }, ctx);
			return stringifyString(item, ctx, onComment, onChompKeep);
		}
	};
	//#endregion
	//#region node_modules/yaml/browser/dist/schema/common/null.js
	const nullTag = {
		identify: (value) => value == null,
		createNode: () => new Scalar(null),
		default: true,
		tag: "tag:yaml.org,2002:null",
		test: /^(?:~|[Nn]ull|NULL)?$/,
		resolve: () => new Scalar(null),
		stringify: ({ source }, ctx) => typeof source === "string" && nullTag.test.test(source) ? source : ctx.options.nullStr
	};
	//#endregion
	//#region node_modules/yaml/browser/dist/schema/core/bool.js
	const boolTag = {
		identify: (value) => typeof value === "boolean",
		default: true,
		tag: "tag:yaml.org,2002:bool",
		test: /^(?:[Tt]rue|TRUE|[Ff]alse|FALSE)$/,
		resolve: (str) => new Scalar(str[0] === "t" || str[0] === "T"),
		stringify({ source, value }, ctx) {
			if (source && boolTag.test.test(source)) {
				if (value === (source[0] === "t" || source[0] === "T")) return source;
			}
			return value ? ctx.options.trueStr : ctx.options.falseStr;
		}
	};
	//#endregion
	//#region node_modules/yaml/browser/dist/stringify/stringifyNumber.js
	function stringifyNumber({ format, minFractionDigits, tag, value }) {
		if (typeof value === "bigint") return String(value);
		const num = typeof value === "number" ? value : Number(value);
		if (!isFinite(num)) return isNaN(num) ? ".nan" : num < 0 ? "-.inf" : ".inf";
		let n = Object.is(value, -0) ? "-0" : JSON.stringify(value);
		if (!format && minFractionDigits && (!tag || tag === "tag:yaml.org,2002:float") && /^-?\d/.test(n) && !n.includes("e")) {
			let i = n.indexOf(".");
			if (i < 0) {
				i = n.length;
				n += ".";
			}
			let d = minFractionDigits - (n.length - i - 1);
			while (d-- > 0) n += "0";
		}
		return n;
	}
	//#endregion
	//#region node_modules/yaml/browser/dist/schema/core/float.js
	const floatNaN$1 = {
		identify: (value) => typeof value === "number",
		default: true,
		tag: "tag:yaml.org,2002:float",
		test: /^(?:[-+]?\.(?:inf|Inf|INF)|\.nan|\.NaN|\.NAN)$/,
		resolve: (str) => str.slice(-3).toLowerCase() === "nan" ? NaN : str[0] === "-" ? Number.NEGATIVE_INFINITY : Number.POSITIVE_INFINITY,
		stringify: stringifyNumber
	};
	const floatExp$1 = {
		identify: (value) => typeof value === "number",
		default: true,
		tag: "tag:yaml.org,2002:float",
		format: "EXP",
		test: /^[-+]?(?:\.[0-9]+|[0-9]+(?:\.[0-9]*)?)[eE][-+]?[0-9]+$/,
		resolve: (str) => parseFloat(str),
		stringify(node) {
			const num = Number(node.value);
			return isFinite(num) ? num.toExponential() : stringifyNumber(node);
		}
	};
	const float$1 = {
		identify: (value) => typeof value === "number",
		default: true,
		tag: "tag:yaml.org,2002:float",
		test: /^[-+]?(?:\.[0-9]+|[0-9]+\.[0-9]*)$/,
		resolve(str) {
			const node = new Scalar(parseFloat(str));
			const dot = str.indexOf(".");
			if (dot !== -1 && str[str.length - 1] === "0") node.minFractionDigits = str.length - dot - 1;
			return node;
		},
		stringify: stringifyNumber
	};
	//#endregion
	//#region node_modules/yaml/browser/dist/schema/core/int.js
	const intIdentify$2 = (value) => typeof value === "bigint" || Number.isInteger(value);
	const intResolve$1 = (str, offset, radix, { intAsBigInt }) => intAsBigInt ? BigInt(str) : parseInt(str.substring(offset), radix);
	function intStringify$1(node, radix, prefix) {
		const { value } = node;
		if (intIdentify$2(value) && value >= 0) return prefix + value.toString(radix);
		return stringifyNumber(node);
	}
	const intOct$1 = {
		identify: (value) => intIdentify$2(value) && value >= 0,
		default: true,
		tag: "tag:yaml.org,2002:int",
		format: "OCT",
		test: /^0o[0-7]+$/,
		resolve: (str, _onError, opt) => intResolve$1(str, 2, 8, opt),
		stringify: (node) => intStringify$1(node, 8, "0o")
	};
	const int$1 = {
		identify: intIdentify$2,
		default: true,
		tag: "tag:yaml.org,2002:int",
		test: /^[-+]?[0-9]+$/,
		resolve: (str, _onError, opt) => intResolve$1(str, 0, 10, opt),
		stringify: stringifyNumber
	};
	const intHex$1 = {
		identify: (value) => intIdentify$2(value) && value >= 0,
		default: true,
		tag: "tag:yaml.org,2002:int",
		format: "HEX",
		test: /^0x[0-9a-fA-F]+$/,
		resolve: (str, _onError, opt) => intResolve$1(str, 2, 16, opt),
		stringify: (node) => intStringify$1(node, 16, "0x")
	};
	//#endregion
	//#region node_modules/yaml/browser/dist/schema/core/schema.js
	const schema$2 = [
		map,
		seq,
		string,
		nullTag,
		boolTag,
		intOct$1,
		int$1,
		intHex$1,
		floatNaN$1,
		floatExp$1,
		float$1
	];
	//#endregion
	//#region node_modules/yaml/browser/dist/schema/json/schema.js
	function intIdentify$1(value) {
		return typeof value === "bigint" || Number.isInteger(value);
	}
	const stringifyJSON = ({ value }) => JSON.stringify(value);
	const jsonScalars = [
		{
			identify: (value) => typeof value === "string",
			default: true,
			tag: "tag:yaml.org,2002:str",
			resolve: (str) => str,
			stringify: stringifyJSON
		},
		{
			identify: (value) => value == null,
			createNode: () => new Scalar(null),
			default: true,
			tag: "tag:yaml.org,2002:null",
			test: /^null$/,
			resolve: () => null,
			stringify: stringifyJSON
		},
		{
			identify: (value) => typeof value === "boolean",
			default: true,
			tag: "tag:yaml.org,2002:bool",
			test: /^true$|^false$/,
			resolve: (str) => str === "true",
			stringify: stringifyJSON
		},
		{
			identify: intIdentify$1,
			default: true,
			tag: "tag:yaml.org,2002:int",
			test: /^-?(?:0|[1-9][0-9]*)$/,
			resolve: (str, _onError, { intAsBigInt }) => intAsBigInt ? BigInt(str) : parseInt(str, 10),
			stringify: ({ value }) => intIdentify$1(value) ? value.toString() : JSON.stringify(value)
		},
		{
			identify: (value) => typeof value === "number",
			default: true,
			tag: "tag:yaml.org,2002:float",
			test: /^-?(?:0|[1-9][0-9]*)(?:\.[0-9]*)?(?:[eE][-+]?[0-9]+)?$/,
			resolve: (str) => parseFloat(str),
			stringify: stringifyJSON
		}
	];
	const schema$1 = [map, seq].concat(jsonScalars, {
		default: true,
		tag: "",
		test: /^/,
		resolve(str, onError) {
			onError(`Unresolved plain scalar ${JSON.stringify(str)}`);
			return str;
		}
	});
	//#endregion
	//#region node_modules/yaml/browser/dist/schema/yaml-1.1/binary.js
	const binary = {
		identify: (value) => value instanceof Uint8Array,
		default: false,
		tag: "tag:yaml.org,2002:binary",
		/**
		* Returns a Buffer in node and an Uint8Array in browsers
		*
		* To use the resulting buffer as an image, you'll want to do something like:
		*
		*   const blob = new Blob([buffer], { type: 'image/jpeg' })
		*   document.querySelector('#photo').src = URL.createObjectURL(blob)
		*/
		resolve(src, onError) {
			if (typeof atob === "function") {
				const str = atob(src.replace(/[\n\r]/g, ""));
				const buffer = new Uint8Array(str.length);
				for (let i = 0; i < str.length; ++i) buffer[i] = str.charCodeAt(i);
				return buffer;
			} else {
				onError("This environment does not support reading binary tags; either Buffer or atob is required");
				return src;
			}
		},
		stringify({ comment, type, value }, ctx, onComment, onChompKeep) {
			if (!value) return "";
			const buf = value;
			let str;
			if (typeof btoa === "function") {
				let s = "";
				for (let i = 0; i < buf.length; ++i) s += String.fromCharCode(buf[i]);
				str = btoa(s);
			} else throw new Error("This environment does not support writing binary tags; either Buffer or btoa is required");
			type ?? (type = Scalar.BLOCK_LITERAL);
			if (type !== Scalar.QUOTE_DOUBLE) {
				const lineWidth = Math.max(ctx.options.lineWidth - ctx.indent.length, ctx.options.minContentWidth);
				const n = Math.ceil(str.length / lineWidth);
				const lines = new Array(n);
				for (let i = 0, o = 0; i < n; ++i, o += lineWidth) lines[i] = str.substr(o, lineWidth);
				str = lines.join(type === Scalar.BLOCK_LITERAL ? "\n" : " ");
			}
			return stringifyString({
				comment,
				type,
				value: str
			}, ctx, onComment, onChompKeep);
		}
	};
	//#endregion
	//#region node_modules/yaml/browser/dist/schema/yaml-1.1/pairs.js
	function resolvePairs(seq, onError) {
		if (isSeq(seq)) for (let i = 0; i < seq.items.length; ++i) {
			let item = seq.items[i];
			if (isPair(item)) continue;
			else if (isMap(item)) {
				if (item.items.length > 1) onError("Each pair must have its own sequence indicator");
				const pair = item.items[0] || new Pair(new Scalar(null));
				if (item.commentBefore) pair.key.commentBefore = pair.key.commentBefore ? `${item.commentBefore}\n${pair.key.commentBefore}` : item.commentBefore;
				if (item.comment) {
					const cn = pair.value ?? pair.key;
					cn.comment = cn.comment ? `${item.comment}\n${cn.comment}` : item.comment;
				}
				item = pair;
			}
			seq.items[i] = isPair(item) ? item : new Pair(item);
		}
		else onError("Expected a sequence for this tag");
		return seq;
	}
	function createPairs(schema, iterable, ctx) {
		const { replacer } = ctx;
		const pairs = new YAMLSeq(schema);
		pairs.tag = "tag:yaml.org,2002:pairs";
		let i = 0;
		if (iterable && Symbol.iterator in Object(iterable)) for (let it of iterable) {
			if (typeof replacer === "function") it = replacer.call(iterable, String(i++), it);
			let key, value;
			if (Array.isArray(it)) {
				if (it.length === 2) {
					key = it[0];
					value = it[1];
				} else throw new TypeError(`Expected [key, value] tuple: ${it}`);
			} else if (it && it instanceof Object) {
				const keys = Object.keys(it);
				if (keys.length === 1) {
					key = keys[0];
					value = it[key];
				} else throw new TypeError(`Expected tuple with one key, not ${keys.length} keys`);
			} else key = it;
			pairs.items.push(createPair(key, value, ctx));
		}
		return pairs;
	}
	const pairs = {
		collection: "seq",
		default: false,
		tag: "tag:yaml.org,2002:pairs",
		resolve: resolvePairs,
		createNode: createPairs
	};
	//#endregion
	//#region node_modules/yaml/browser/dist/schema/yaml-1.1/omap.js
	var YAMLOMap = class YAMLOMap extends YAMLSeq {
		constructor() {
			super();
			this.add = YAMLMap.prototype.add.bind(this);
			this.delete = YAMLMap.prototype.delete.bind(this);
			this.get = YAMLMap.prototype.get.bind(this);
			this.has = YAMLMap.prototype.has.bind(this);
			this.set = YAMLMap.prototype.set.bind(this);
			this.tag = YAMLOMap.tag;
		}
		/**
		* If `ctx` is given, the return type is actually `Map<unknown, unknown>`,
		* but TypeScript won't allow widening the signature of a child method.
		*/
		toJSON(_, ctx) {
			if (!ctx) return super.toJSON(_);
			const map = /* @__PURE__ */ new Map();
			if (ctx?.onCreate) ctx.onCreate(map);
			for (const pair of this.items) {
				let key, value;
				if (isPair(pair)) {
					key = toJS(pair.key, "", ctx);
					value = toJS(pair.value, key, ctx);
				} else key = toJS(pair, "", ctx);
				if (map.has(key)) throw new Error("Ordered maps must not include duplicate keys");
				map.set(key, value);
			}
			return map;
		}
		static from(schema, iterable, ctx) {
			const pairs = createPairs(schema, iterable, ctx);
			const omap = new this();
			omap.items = pairs.items;
			return omap;
		}
	};
	YAMLOMap.tag = "tag:yaml.org,2002:omap";
	const omap = {
		collection: "seq",
		identify: (value) => value instanceof Map,
		nodeClass: YAMLOMap,
		default: false,
		tag: "tag:yaml.org,2002:omap",
		resolve(seq, onError) {
			const pairs = resolvePairs(seq, onError);
			const seenKeys = [];
			for (const { key } of pairs.items) if (isScalar(key)) {
				if (seenKeys.includes(key.value)) onError(`Ordered maps must not include duplicate keys: ${key.value}`);
				else seenKeys.push(key.value);
			}
			return Object.assign(new YAMLOMap(), pairs);
		},
		createNode: (schema, iterable, ctx) => YAMLOMap.from(schema, iterable, ctx)
	};
	//#endregion
	//#region node_modules/yaml/browser/dist/schema/yaml-1.1/bool.js
	function boolStringify({ value, source }, ctx) {
		if (source && (value ? trueTag : falseTag).test.test(source)) return source;
		return value ? ctx.options.trueStr : ctx.options.falseStr;
	}
	const trueTag = {
		identify: (value) => value === true,
		default: true,
		tag: "tag:yaml.org,2002:bool",
		test: /^(?:Y|y|[Yy]es|YES|[Tt]rue|TRUE|[Oo]n|ON)$/,
		resolve: () => new Scalar(true),
		stringify: boolStringify
	};
	const falseTag = {
		identify: (value) => value === false,
		default: true,
		tag: "tag:yaml.org,2002:bool",
		test: /^(?:N|n|[Nn]o|NO|[Ff]alse|FALSE|[Oo]ff|OFF)$/,
		resolve: () => new Scalar(false),
		stringify: boolStringify
	};
	//#endregion
	//#region node_modules/yaml/browser/dist/schema/yaml-1.1/float.js
	const floatNaN = {
		identify: (value) => typeof value === "number",
		default: true,
		tag: "tag:yaml.org,2002:float",
		test: /^(?:[-+]?\.(?:inf|Inf|INF)|\.nan|\.NaN|\.NAN)$/,
		resolve: (str) => str.slice(-3).toLowerCase() === "nan" ? NaN : str[0] === "-" ? Number.NEGATIVE_INFINITY : Number.POSITIVE_INFINITY,
		stringify: stringifyNumber
	};
	const floatExp = {
		identify: (value) => typeof value === "number",
		default: true,
		tag: "tag:yaml.org,2002:float",
		format: "EXP",
		test: /^[-+]?(?:[0-9][0-9_]*)?(?:\.[0-9_]*)?[eE][-+]?[0-9]+$/,
		resolve: (str) => parseFloat(str.replace(/_/g, "")),
		stringify(node) {
			const num = Number(node.value);
			return isFinite(num) ? num.toExponential() : stringifyNumber(node);
		}
	};
	const float = {
		identify: (value) => typeof value === "number",
		default: true,
		tag: "tag:yaml.org,2002:float",
		test: /^[-+]?(?:[0-9][0-9_]*)?\.[0-9_]*$/,
		resolve(str) {
			const node = new Scalar(parseFloat(str.replace(/_/g, "")));
			const dot = str.indexOf(".");
			if (dot !== -1) {
				const f = str.substring(dot + 1).replace(/_/g, "");
				if (f[f.length - 1] === "0") node.minFractionDigits = f.length;
			}
			return node;
		},
		stringify: stringifyNumber
	};
	//#endregion
	//#region node_modules/yaml/browser/dist/schema/yaml-1.1/int.js
	const intIdentify = (value) => typeof value === "bigint" || Number.isInteger(value);
	function intResolve(str, offset, radix, { intAsBigInt }) {
		const sign = str[0];
		if (sign === "-" || sign === "+") offset += 1;
		str = str.substring(offset).replace(/_/g, "");
		if (intAsBigInt) {
			switch (radix) {
				case 2:
					str = `0b${str}`;
					break;
				case 8:
					str = `0o${str}`;
					break;
				case 16: str = `0x${str}`;
			}
			const n = BigInt(str);
			return sign === "-" ? BigInt(-1) * n : n;
		}
		const n = parseInt(str, radix);
		return sign === "-" ? -1 * n : n;
	}
	function intStringify(node, radix, prefix) {
		const { value } = node;
		if (intIdentify(value)) {
			const str = value.toString(radix);
			return value < 0 ? "-" + prefix + str.substr(1) : prefix + str;
		}
		return stringifyNumber(node);
	}
	const intBin = {
		identify: intIdentify,
		default: true,
		tag: "tag:yaml.org,2002:int",
		format: "BIN",
		test: /^[-+]?0b[0-1_]+$/,
		resolve: (str, _onError, opt) => intResolve(str, 2, 2, opt),
		stringify: (node) => intStringify(node, 2, "0b")
	};
	const intOct = {
		identify: intIdentify,
		default: true,
		tag: "tag:yaml.org,2002:int",
		format: "OCT",
		test: /^[-+]?0[0-7_]+$/,
		resolve: (str, _onError, opt) => intResolve(str, 1, 8, opt),
		stringify: (node) => intStringify(node, 8, "0")
	};
	const int = {
		identify: intIdentify,
		default: true,
		tag: "tag:yaml.org,2002:int",
		test: /^[-+]?[0-9][0-9_]*$/,
		resolve: (str, _onError, opt) => intResolve(str, 0, 10, opt),
		stringify: stringifyNumber
	};
	const intHex = {
		identify: intIdentify,
		default: true,
		tag: "tag:yaml.org,2002:int",
		format: "HEX",
		test: /^[-+]?0x[0-9a-fA-F_]+$/,
		resolve: (str, _onError, opt) => intResolve(str, 2, 16, opt),
		stringify: (node) => intStringify(node, 16, "0x")
	};
	//#endregion
	//#region node_modules/yaml/browser/dist/schema/yaml-1.1/set.js
	var YAMLSet = class YAMLSet extends YAMLMap {
		constructor(schema) {
			super(schema);
			this.tag = YAMLSet.tag;
		}
		add(key) {
			let pair;
			if (isPair(key)) pair = key;
			else if (key && typeof key === "object" && "key" in key && "value" in key && key.value === null) pair = new Pair(key.key, null);
			else pair = new Pair(key, null);
			if (!findPair(this.items, pair.key)) this.items.push(pair);
		}
		/**
		* If `keepPair` is `true`, returns the Pair matching `key`.
		* Otherwise, returns the value of that Pair's key.
		*/
		get(key, keepPair) {
			const pair = findPair(this.items, key);
			return !keepPair && isPair(pair) ? isScalar(pair.key) ? pair.key.value : pair.key : pair;
		}
		set(key, value) {
			if (typeof value !== "boolean") throw new Error(`Expected boolean value for set(key, value) in a YAML set, not ${typeof value}`);
			const prev = findPair(this.items, key);
			if (prev && !value) this.items.splice(this.items.indexOf(prev), 1);
			else if (!prev && value) this.items.push(new Pair(key));
		}
		toJSON(_, ctx) {
			return super.toJSON(_, ctx, Set);
		}
		toString(ctx, onComment, onChompKeep) {
			if (!ctx) return JSON.stringify(this);
			if (this.hasAllNullValues(true)) return super.toString(Object.assign({}, ctx, { allNullValues: true }), onComment, onChompKeep);
			else throw new Error("Set items must all have null values");
		}
		static from(schema, iterable, ctx) {
			const { replacer } = ctx;
			const set = new this(schema);
			if (iterable && Symbol.iterator in Object(iterable)) for (let value of iterable) {
				if (typeof replacer === "function") value = replacer.call(iterable, value, value);
				set.items.push(createPair(value, null, ctx));
			}
			return set;
		}
	};
	YAMLSet.tag = "tag:yaml.org,2002:set";
	const set = {
		collection: "map",
		identify: (value) => value instanceof Set,
		nodeClass: YAMLSet,
		default: false,
		tag: "tag:yaml.org,2002:set",
		createNode: (schema, iterable, ctx) => YAMLSet.from(schema, iterable, ctx),
		resolve(map, onError) {
			if (isMap(map)) {
				if (map.hasAllNullValues(true)) return Object.assign(new YAMLSet(), map);
				else onError("Set items must all have null values");
			} else onError("Expected a mapping for this tag");
			return map;
		}
	};
	//#endregion
	//#region node_modules/yaml/browser/dist/schema/yaml-1.1/timestamp.js
	/** Internal types handle bigint as number, because TS can't figure it out. */
	function parseSexagesimal(str, asBigInt) {
		const sign = str[0];
		const parts = sign === "-" || sign === "+" ? str.substring(1) : str;
		const num = (n) => asBigInt ? BigInt(n) : Number(n);
		const res = parts.replace(/_/g, "").split(":").reduce((res, p) => res * num(60) + num(p), num(0));
		return sign === "-" ? num(-1) * res : res;
	}
	/**
	* hhhh:mm:ss.sss
	*
	* Internal types handle bigint as number, because TS can't figure it out.
	*/
	function stringifySexagesimal(node) {
		let { value } = node;
		let num = (n) => n;
		if (typeof value === "bigint") num = (n) => BigInt(n);
		else if (isNaN(value) || !isFinite(value)) return stringifyNumber(node);
		let sign = "";
		if (value < 0) {
			sign = "-";
			value *= num(-1);
		}
		const _60 = num(60);
		const parts = [value % _60];
		if (value < 60) parts.unshift(0);
		else {
			value = (value - parts[0]) / _60;
			parts.unshift(value % _60);
			if (value >= 60) {
				value = (value - parts[0]) / _60;
				parts.unshift(value);
			}
		}
		return sign + parts.map((n) => String(n).padStart(2, "0")).join(":").replace(/000000\d*$/, "");
	}
	const intTime = {
		identify: (value) => typeof value === "bigint" || Number.isInteger(value),
		default: true,
		tag: "tag:yaml.org,2002:int",
		format: "TIME",
		test: /^[-+]?[0-9][0-9_]*(?::[0-5]?[0-9])+$/,
		resolve: (str, _onError, { intAsBigInt }) => parseSexagesimal(str, intAsBigInt),
		stringify: stringifySexagesimal
	};
	const floatTime = {
		identify: (value) => typeof value === "number",
		default: true,
		tag: "tag:yaml.org,2002:float",
		format: "TIME",
		test: /^[-+]?[0-9][0-9_]*(?::[0-5]?[0-9])+\.[0-9_]*$/,
		resolve: (str) => parseSexagesimal(str, false),
		stringify: stringifySexagesimal
	};
	const timestamp = {
		identify: (value) => value instanceof Date,
		default: true,
		tag: "tag:yaml.org,2002:timestamp",
		test: RegExp("^([0-9]{4})-([0-9]{1,2})-([0-9]{1,2})(?:(?:t|T|[ \\t]+)([0-9]{1,2}):([0-9]{1,2}):([0-9]{1,2}(\\.[0-9]+)?)(?:[ \\t]*(Z|[-+][012]?[0-9](?::[0-9]{2})?))?)?$"),
		resolve(str) {
			const match = str.match(timestamp.test);
			if (!match) throw new Error("!!timestamp expects a date, starting with yyyy-mm-dd");
			const [, year, month, day, hour, minute, second] = match.map(Number);
			const millisec = match[7] ? Number((match[7] + "00").substr(1, 3)) : 0;
			let date = Date.UTC(year, month - 1, day, hour || 0, minute || 0, second || 0, millisec);
			const tz = match[8];
			if (tz && tz !== "Z") {
				let d = parseSexagesimal(tz, false);
				if (Math.abs(d) < 30) d *= 60;
				date -= 6e4 * d;
			}
			return new Date(date);
		},
		stringify: ({ value }) => value?.toISOString().replace(/(T00:00:00)?\.000Z$/, "") ?? ""
	};
	//#endregion
	//#region node_modules/yaml/browser/dist/schema/yaml-1.1/schema.js
	const schema = [
		map,
		seq,
		string,
		nullTag,
		trueTag,
		falseTag,
		intBin,
		intOct,
		int,
		intHex,
		floatNaN,
		floatExp,
		float,
		binary,
		merge,
		omap,
		pairs,
		set,
		intTime,
		floatTime,
		timestamp
	];
	//#endregion
	//#region node_modules/yaml/browser/dist/schema/tags.js
	const schemas = /* @__PURE__ */ new Map([
		["core", schema$2],
		["failsafe", [
			map,
			seq,
			string
		]],
		["json", schema$1],
		["yaml11", schema],
		["yaml-1.1", schema]
	]);
	const tagsByName = {
		binary,
		bool: boolTag,
		float: float$1,
		floatExp: floatExp$1,
		floatNaN: floatNaN$1,
		floatTime,
		int: int$1,
		intHex: intHex$1,
		intOct: intOct$1,
		intTime,
		map,
		merge,
		null: nullTag,
		omap,
		pairs,
		seq,
		set,
		timestamp
	};
	const coreKnownTags = {
		"tag:yaml.org,2002:binary": binary,
		"tag:yaml.org,2002:merge": merge,
		"tag:yaml.org,2002:omap": omap,
		"tag:yaml.org,2002:pairs": pairs,
		"tag:yaml.org,2002:set": set,
		"tag:yaml.org,2002:timestamp": timestamp
	};
	function getTags(customTags, schemaName, addMergeTag) {
		const schemaTags = schemas.get(schemaName);
		if (schemaTags && !customTags) return addMergeTag && !schemaTags.includes(merge) ? schemaTags.concat(merge) : schemaTags.slice();
		let tags = schemaTags;
		if (!tags) {
			if (Array.isArray(customTags)) tags = [];
			else {
				const keys = Array.from(schemas.keys()).filter((key) => key !== "yaml11").map((key) => JSON.stringify(key)).join(", ");
				throw new Error(`Unknown schema "${schemaName}"; use one of ${keys} or define customTags array`);
			}
		}
		if (Array.isArray(customTags)) for (const tag of customTags) tags = tags.concat(tag);
		else if (typeof customTags === "function") tags = customTags(tags.slice());
		if (addMergeTag) tags = tags.concat(merge);
		return tags.reduce((tags, tag) => {
			const tagObj = typeof tag === "string" ? tagsByName[tag] : tag;
			if (!tagObj) {
				const tagName = JSON.stringify(tag);
				const keys = Object.keys(tagsByName).map((key) => JSON.stringify(key)).join(", ");
				throw new Error(`Unknown custom tag ${tagName}; use one of ${keys}`);
			}
			if (!tags.includes(tagObj)) tags.push(tagObj);
			return tags;
		}, []);
	}
	//#endregion
	//#region node_modules/yaml/browser/dist/schema/Schema.js
	const sortMapEntriesByKey = (a, b) => a.key < b.key ? -1 : a.key > b.key ? 1 : 0;
	var Schema = class Schema {
		constructor({ compat, customTags, merge, resolveKnownTags, schema, sortMapEntries, toStringDefaults }) {
			this.compat = Array.isArray(compat) ? getTags(compat, "compat") : compat ? getTags(null, compat) : null;
			this.name = typeof schema === "string" && schema || "core";
			this.knownTags = resolveKnownTags ? coreKnownTags : {};
			this.tags = getTags(customTags, this.name, merge);
			this.toStringOptions = toStringDefaults ?? null;
			Object.defineProperty(this, MAP, { value: map });
			Object.defineProperty(this, SCALAR$1, { value: string });
			Object.defineProperty(this, SEQ, { value: seq });
			this.sortMapEntries = typeof sortMapEntries === "function" ? sortMapEntries : sortMapEntries === true ? sortMapEntriesByKey : null;
		}
		clone() {
			const copy = Object.create(Schema.prototype, Object.getOwnPropertyDescriptors(this));
			copy.tags = this.tags.slice();
			return copy;
		}
	};
	//#endregion
	//#region node_modules/yaml/browser/dist/stringify/stringifyDocument.js
	function stringifyDocument(doc, options) {
		const lines = [];
		let hasDirectives = options.directives === true;
		if (options.directives !== false && doc.directives) {
			const dir = doc.directives.toString(doc);
			if (dir) {
				lines.push(dir);
				hasDirectives = true;
			} else if (doc.directives.docStart) hasDirectives = true;
		}
		if (hasDirectives) lines.push("---");
		const ctx = createStringifyContext(doc, options);
		const { commentString } = ctx.options;
		if (doc.commentBefore) {
			if (lines.length !== 1) lines.unshift("");
			const cs = commentString(doc.commentBefore);
			lines.unshift(indentComment(cs, ""));
		}
		let chompKeep = false;
		let contentComment = null;
		if (doc.contents) {
			if (isNode(doc.contents)) {
				if (doc.contents.spaceBefore && hasDirectives) lines.push("");
				if (doc.contents.commentBefore) {
					const cs = commentString(doc.contents.commentBefore);
					lines.push(indentComment(cs, ""));
				}
				ctx.forceBlockIndent = !!doc.comment;
				contentComment = doc.contents.comment;
			}
			const onChompKeep = contentComment ? void 0 : () => chompKeep = true;
			let body = stringify(doc.contents, ctx, () => contentComment = null, onChompKeep);
			if (contentComment) body += lineComment(body, "", commentString(contentComment));
			if ((body[0] === "|" || body[0] === ">") && lines[lines.length - 1] === "---") lines[lines.length - 1] = `--- ${body}`;
			else lines.push(body);
		} else lines.push(stringify(doc.contents, ctx));
		if (doc.directives?.docEnd) {
			if (doc.comment) {
				const cs = commentString(doc.comment);
				if (cs.includes("\n")) {
					lines.push("...");
					lines.push(indentComment(cs, ""));
				} else lines.push(`... ${cs}`);
			} else lines.push("...");
		} else {
			let dc = doc.comment;
			if (dc && chompKeep) dc = dc.replace(/^\n+/, "");
			if (dc) {
				if ((!chompKeep || contentComment) && lines[lines.length - 1] !== "") lines.push("");
				lines.push(indentComment(commentString(dc), ""));
			}
		}
		return lines.join("\n") + "\n";
	}
	//#endregion
	//#region node_modules/yaml/browser/dist/doc/Document.js
	var Document = class Document {
		constructor(value, replacer, options) {
			/** A comment before this Document */
			this.commentBefore = null;
			/** A comment immediately after this Document */
			this.comment = null;
			/** Errors encountered during parsing. */
			this.errors = [];
			/** Warnings encountered during parsing. */
			this.warnings = [];
			Object.defineProperty(this, NODE_TYPE, { value: DOC });
			let _replacer = null;
			if (typeof replacer === "function" || Array.isArray(replacer)) _replacer = replacer;
			else if (options === void 0 && replacer) {
				options = replacer;
				replacer = void 0;
			}
			const opt = Object.assign({
				intAsBigInt: false,
				keepSourceTokens: false,
				logLevel: "warn",
				prettyErrors: true,
				strict: true,
				stringKeys: false,
				uniqueKeys: true,
				version: "1.2"
			}, options);
			this.options = opt;
			let { version } = opt;
			if (options?._directives) {
				this.directives = options._directives.atDocument();
				if (this.directives.yaml.explicit) version = this.directives.yaml.version;
			} else this.directives = new Directives({ version });
			this.setSchema(version, options);
			this.contents = value === void 0 ? null : this.createNode(value, _replacer, options);
		}
		/**
		* Create a deep copy of this Document and its contents.
		*
		* Custom Node values that inherit from `Object` still refer to their original instances.
		*/
		clone() {
			const copy = Object.create(Document.prototype, { [NODE_TYPE]: { value: DOC } });
			copy.commentBefore = this.commentBefore;
			copy.comment = this.comment;
			copy.errors = this.errors.slice();
			copy.warnings = this.warnings.slice();
			copy.options = Object.assign({}, this.options);
			if (this.directives) copy.directives = this.directives.clone();
			copy.schema = this.schema.clone();
			copy.contents = isNode(this.contents) ? this.contents.clone(copy.schema) : this.contents;
			if (this.range) copy.range = this.range.slice();
			return copy;
		}
		/** Adds a value to the document. */
		add(value) {
			if (assertCollection(this.contents)) this.contents.add(value);
		}
		/** Adds a value to the document. */
		addIn(path, value) {
			if (assertCollection(this.contents)) this.contents.addIn(path, value);
		}
		/**
		* Create a new `Alias` node, ensuring that the target `node` has the required anchor.
		*
		* If `node` already has an anchor, `name` is ignored.
		* Otherwise, the `node.anchor` value will be set to `name`,
		* or if an anchor with that name is already present in the document,
		* `name` will be used as a prefix for a new unique anchor.
		* If `name` is undefined, the generated anchor will use 'a' as a prefix.
		*/
		createAlias(node, name) {
			if (!node.anchor) {
				const prev = anchorNames(this);
				node.anchor = !name || prev.has(name) ? findNewAnchor(name || "a", prev) : name;
			}
			return new Alias(node.anchor);
		}
		createNode(value, replacer, options) {
			let _replacer = void 0;
			if (typeof replacer === "function") {
				value = replacer.call({ "": value }, "", value);
				_replacer = replacer;
			} else if (Array.isArray(replacer)) {
				const keyToStr = (v) => typeof v === "number" || v instanceof String || v instanceof Number;
				const asStr = replacer.filter(keyToStr).map(String);
				if (asStr.length > 0) replacer = replacer.concat(asStr);
				_replacer = replacer;
			} else if (options === void 0 && replacer) {
				options = replacer;
				replacer = void 0;
			}
			const { aliasDuplicateObjects, anchorPrefix, flow, keepUndefined, onTagObj, tag } = options ?? {};
			const { onAnchor, setAnchors, sourceObjects } = createNodeAnchors(this, anchorPrefix || "a");
			const ctx = {
				aliasDuplicateObjects: aliasDuplicateObjects ?? true,
				keepUndefined: keepUndefined ?? false,
				onAnchor,
				onTagObj,
				replacer: _replacer,
				schema: this.schema,
				sourceObjects
			};
			const node = createNode(value, tag, ctx);
			if (flow && isCollection(node)) node.flow = true;
			setAnchors();
			return node;
		}
		/**
		* Convert a key and a value into a `Pair` using the current schema,
		* recursively wrapping all values as `Scalar` or `Collection` nodes.
		*/
		createPair(key, value, options = {}) {
			return new Pair(this.createNode(key, null, options), this.createNode(value, null, options));
		}
		/**
		* Removes a value from the document.
		* @returns `true` if the item was found and removed.
		*/
		delete(key) {
			return assertCollection(this.contents) ? this.contents.delete(key) : false;
		}
		/**
		* Removes a value from the document.
		* @returns `true` if the item was found and removed.
		*/
		deleteIn(path) {
			if (isEmptyPath(path)) {
				if (this.contents == null) return false;
				this.contents = null;
				return true;
			}
			return assertCollection(this.contents) ? this.contents.deleteIn(path) : false;
		}
		/**
		* Returns item at `key`, or `undefined` if not found. By default unwraps
		* scalar values from their surrounding node; to disable set `keepScalar` to
		* `true` (collections are always returned intact).
		*/
		get(key, keepScalar) {
			return isCollection(this.contents) ? this.contents.get(key, keepScalar) : void 0;
		}
		/**
		* Returns item at `path`, or `undefined` if not found. By default unwraps
		* scalar values from their surrounding node; to disable set `keepScalar` to
		* `true` (collections are always returned intact).
		*/
		getIn(path, keepScalar) {
			if (isEmptyPath(path)) return !keepScalar && isScalar(this.contents) ? this.contents.value : this.contents;
			return isCollection(this.contents) ? this.contents.getIn(path, keepScalar) : void 0;
		}
		/**
		* Checks if the document includes a value with the key `key`.
		*/
		has(key) {
			return isCollection(this.contents) ? this.contents.has(key) : false;
		}
		/**
		* Checks if the document includes a value at `path`.
		*/
		hasIn(path) {
			if (isEmptyPath(path)) return this.contents !== void 0;
			return isCollection(this.contents) ? this.contents.hasIn(path) : false;
		}
		/**
		* Sets a value in this document. For `!!set`, `value` needs to be a
		* boolean to add/remove the item from the set.
		*/
		set(key, value) {
			if (this.contents == null) this.contents = collectionFromPath(this.schema, [key], value);
			else if (assertCollection(this.contents)) this.contents.set(key, value);
		}
		/**
		* Sets a value in this document. For `!!set`, `value` needs to be a
		* boolean to add/remove the item from the set.
		*/
		setIn(path, value) {
			if (isEmptyPath(path)) this.contents = value;
			else if (this.contents == null) this.contents = collectionFromPath(this.schema, Array.from(path), value);
			else if (assertCollection(this.contents)) this.contents.setIn(path, value);
		}
		/**
		* Change the YAML version and schema used by the document.
		* A `null` version disables support for directives, explicit tags, anchors, and aliases.
		* It also requires the `schema` option to be given as a `Schema` instance value.
		*
		* Overrides all previously set schema options.
		*/
		setSchema(version, options = {}) {
			if (typeof version === "number") version = String(version);
			let opt;
			switch (version) {
				case "1.1":
					if (this.directives) this.directives.yaml.version = "1.1";
					else this.directives = new Directives({ version: "1.1" });
					opt = {
						resolveKnownTags: false,
						schema: "yaml-1.1"
					};
					break;
				case "1.2":
				case "next":
					if (this.directives) this.directives.yaml.version = version;
					else this.directives = new Directives({ version });
					opt = {
						resolveKnownTags: true,
						schema: "core"
					};
					break;
				case null:
					if (this.directives) delete this.directives;
					opt = null;
					break;
				default: {
					const sv = JSON.stringify(version);
					throw new Error(`Expected '1.1', '1.2' or null as first argument, but found: ${sv}`);
				}
			}
			if (options.schema instanceof Object) this.schema = options.schema;
			else if (opt) this.schema = new Schema(Object.assign(opt, options));
			else throw new Error(`With a null YAML version, the { schema: Schema } option is required`);
		}
		toJS({ json, jsonArg, mapAsMap, maxAliasCount, onAnchor, reviver } = {}) {
			const ctx = {
				anchors: /* @__PURE__ */ new Map(),
				doc: this,
				keep: !json,
				mapAsMap: mapAsMap === true,
				mapKeyWarned: false,
				maxAliasCount: typeof maxAliasCount === "number" ? maxAliasCount : 100
			};
			const res = toJS(this.contents, jsonArg ?? "", ctx);
			if (typeof onAnchor === "function") for (const { count, res } of ctx.anchors.values()) onAnchor(res, count);
			return typeof reviver === "function" ? applyReviver(reviver, { "": res }, "", res) : res;
		}
		/**
		* A JSON representation of the document `contents`.
		*
		* @param jsonArg Used by `JSON.stringify` to indicate the array index or
		*   property name.
		*/
		toJSON(jsonArg, onAnchor) {
			return this.toJS({
				json: true,
				jsonArg,
				mapAsMap: false,
				onAnchor
			});
		}
		/** A YAML representation of the document. */
		toString(options = {}) {
			if (this.errors.length > 0) throw new Error("Document with errors cannot be stringified");
			if ("indent" in options && (!Number.isInteger(options.indent) || Number(options.indent) <= 0)) {
				const s = JSON.stringify(options.indent);
				throw new Error(`"indent" option must be a positive integer, not ${s}`);
			}
			return stringifyDocument(this, options);
		}
	};
	function assertCollection(contents) {
		if (isCollection(contents)) return true;
		throw new Error("Expected a YAML collection as document contents");
	}
	//#endregion
	//#region node_modules/yaml/browser/dist/errors.js
	var YAMLError = class extends Error {
		constructor(name, pos, code, message) {
			super();
			this.name = name;
			this.code = code;
			this.message = message;
			this.pos = pos;
		}
	};
	var YAMLParseError = class extends YAMLError {
		constructor(pos, code, message) {
			super("YAMLParseError", pos, code, message);
		}
	};
	var YAMLWarning = class extends YAMLError {
		constructor(pos, code, message) {
			super("YAMLWarning", pos, code, message);
		}
	};
	const prettifyError = (src, lc) => (error) => {
		if (error.pos[0] === -1) return;
		error.linePos = error.pos.map((pos) => lc.linePos(pos));
		const { line, col } = error.linePos[0];
		error.message += ` at line ${line}, column ${col}`;
		let ci = col - 1;
		let lineStr = src.substring(lc.lineStarts[line - 1], lc.lineStarts[line]).replace(/[\n\r]+$/, "");
		if (ci >= 60 && lineStr.length > 80) {
			const trimStart = Math.min(ci - 39, lineStr.length - 79);
			lineStr = "…" + lineStr.substring(trimStart);
			ci -= trimStart - 1;
		}
		if (lineStr.length > 80) lineStr = lineStr.substring(0, 79) + "…";
		if (line > 1 && /^ *$/.test(lineStr.substring(0, ci))) {
			let prev = src.substring(lc.lineStarts[line - 2], lc.lineStarts[line - 1]);
			if (prev.length > 80) prev = prev.substring(0, 79) + "…\n";
			lineStr = prev + lineStr;
		}
		if (/[^ ]/.test(lineStr)) {
			let count = 1;
			const end = error.linePos[1];
			if (end?.line === line && end.col > col) count = Math.max(1, Math.min(end.col - col, 80 - ci));
			const pointer = " ".repeat(ci) + "^".repeat(count);
			error.message += `:\n\n${lineStr}\n${pointer}\n`;
		}
	};
	//#endregion
	//#region node_modules/yaml/browser/dist/compose/resolve-props.js
	function resolveProps(tokens, { flow, indicator, next, offset, onError, parentIndent, startOnNewline }) {
		let spaceBefore = false;
		let atNewline = startOnNewline;
		let hasSpace = startOnNewline;
		let comment = "";
		let commentSep = "";
		let hasNewline = false;
		let reqSpace = false;
		let tab = null;
		let anchor = null;
		let tag = null;
		let newlineAfterProp = null;
		let comma = null;
		let found = null;
		let start = null;
		for (const token of tokens) {
			if (reqSpace) {
				if (token.type !== "space" && token.type !== "newline" && token.type !== "comma") onError(token.offset, "MISSING_CHAR", "Tags and anchors must be separated from the next token by white space");
				reqSpace = false;
			}
			if (tab) {
				if (atNewline && token.type !== "comment" && token.type !== "newline") onError(tab, "TAB_AS_INDENT", "Tabs are not allowed as indentation");
				tab = null;
			}
			switch (token.type) {
				case "space":
					if (!flow && (indicator !== "doc-start" || next?.type !== "flow-collection") && token.source.includes("	")) tab = token;
					hasSpace = true;
					break;
				case "comment": {
					if (!hasSpace) onError(token, "MISSING_CHAR", "Comments must be separated from other tokens by white space characters");
					const cb = token.source.substring(1) || " ";
					if (!comment) comment = cb;
					else comment += commentSep + cb;
					commentSep = "";
					atNewline = false;
					break;
				}
				case "newline":
					if (atNewline) {
						if (comment) comment += token.source;
						else if (!found || indicator !== "seq-item-ind") spaceBefore = true;
					} else commentSep += token.source;
					atNewline = true;
					hasNewline = true;
					if (anchor || tag) newlineAfterProp = token;
					hasSpace = true;
					break;
				case "anchor":
					if (anchor) onError(token, "MULTIPLE_ANCHORS", "A node can have at most one anchor");
					if (token.source.endsWith(":")) onError(token.offset + token.source.length - 1, "BAD_ALIAS", "Anchor ending in : is ambiguous", true);
					anchor = token;
					start ?? (start = token.offset);
					atNewline = false;
					hasSpace = false;
					reqSpace = true;
					break;
				case "tag":
					if (tag) onError(token, "MULTIPLE_TAGS", "A node can have at most one tag");
					tag = token;
					start ?? (start = token.offset);
					atNewline = false;
					hasSpace = false;
					reqSpace = true;
					break;
				case indicator:
					if (anchor || tag) onError(token, "BAD_PROP_ORDER", `Anchors and tags must be after the ${token.source} indicator`);
					if (found) onError(token, "UNEXPECTED_TOKEN", `Unexpected ${token.source} in ${flow ?? "collection"}`);
					found = token;
					atNewline = indicator === "seq-item-ind" || indicator === "explicit-key-ind";
					hasSpace = false;
					break;
				case "comma": if (flow) {
					if (comma) onError(token, "UNEXPECTED_TOKEN", `Unexpected , in ${flow}`);
					comma = token;
					atNewline = false;
					hasSpace = false;
					break;
				}
				default:
					onError(token, "UNEXPECTED_TOKEN", `Unexpected ${token.type} token`);
					atNewline = false;
					hasSpace = false;
			}
		}
		const last = tokens[tokens.length - 1];
		const end = last ? last.offset + last.source.length : offset;
		if (reqSpace && next && next.type !== "space" && next.type !== "newline" && next.type !== "comma" && (next.type !== "scalar" || next.source !== "")) onError(next.offset, "MISSING_CHAR", "Tags and anchors must be separated from the next token by white space");
		if (tab && (atNewline && tab.indent <= parentIndent || next?.type === "block-map" || next?.type === "block-seq")) onError(tab, "TAB_AS_INDENT", "Tabs are not allowed as indentation");
		return {
			comma,
			found,
			spaceBefore,
			comment,
			hasNewline,
			anchor,
			tag,
			newlineAfterProp,
			end,
			start: start ?? end
		};
	}
	//#endregion
	//#region node_modules/yaml/browser/dist/compose/util-contains-newline.js
	function containsNewline(key) {
		if (!key) return null;
		switch (key.type) {
			case "alias":
			case "scalar":
			case "double-quoted-scalar":
			case "single-quoted-scalar":
				if (key.source.includes("\n")) return true;
				if (key.end) {
					for (const st of key.end) if (st.type === "newline") return true;
				}
				return false;
			case "flow-collection":
				for (const it of key.items) {
					for (const st of it.start) if (st.type === "newline") return true;
					if (it.sep) {
						for (const st of it.sep) if (st.type === "newline") return true;
					}
					if (containsNewline(it.key) || containsNewline(it.value)) return true;
				}
				return false;
			default: return true;
		}
	}
	//#endregion
	//#region node_modules/yaml/browser/dist/compose/util-flow-indent-check.js
	function flowIndentCheck(indent, fc, onError) {
		if (fc?.type === "flow-collection") {
			const end = fc.end[0];
			if (end.indent === indent && (end.source === "]" || end.source === "}") && containsNewline(fc)) onError(end, "BAD_INDENT", "Flow end indicator should be more indented than parent", true);
		}
	}
	//#endregion
	//#region node_modules/yaml/browser/dist/compose/util-map-includes.js
	function mapIncludes(ctx, items, search) {
		const { uniqueKeys } = ctx.options;
		if (uniqueKeys === false) return false;
		const isEqual = typeof uniqueKeys === "function" ? uniqueKeys : (a, b) => a === b || isScalar(a) && isScalar(b) && a.value === b.value;
		return items.some((pair) => isEqual(pair.key, search));
	}
	//#endregion
	//#region node_modules/yaml/browser/dist/compose/resolve-block-map.js
	const startColMsg = "All mapping items must start at the same column";
	function resolveBlockMap({ composeNode, composeEmptyNode }, ctx, bm, onError, tag) {
		const map = new ((tag?.nodeClass) ?? YAMLMap)(ctx.schema);
		if (ctx.atRoot) ctx.atRoot = false;
		let offset = bm.offset;
		let commentEnd = null;
		for (const collItem of bm.items) {
			const { start, key, sep, value } = collItem;
			const keyProps = resolveProps(start, {
				indicator: "explicit-key-ind",
				next: key ?? sep?.[0],
				offset,
				onError,
				parentIndent: bm.indent,
				startOnNewline: true
			});
			const implicitKey = !keyProps.found;
			if (implicitKey) {
				if (key) {
					if (key.type === "block-seq") onError(offset, "BLOCK_AS_IMPLICIT_KEY", "A block sequence may not be used as an implicit map key");
					else if ("indent" in key && key.indent !== bm.indent) onError(offset, "BAD_INDENT", startColMsg);
				}
				if (!keyProps.anchor && !keyProps.tag && !sep) {
					commentEnd = keyProps.end;
					if (keyProps.comment) {
						if (map.comment) map.comment += "\n" + keyProps.comment;
						else map.comment = keyProps.comment;
					}
					continue;
				}
				if (keyProps.newlineAfterProp || containsNewline(key)) onError(key ?? start[start.length - 1], "MULTILINE_IMPLICIT_KEY", "Implicit keys need to be on a single line");
			} else if (keyProps.found?.indent !== bm.indent) onError(offset, "BAD_INDENT", startColMsg);
			ctx.atKey = true;
			const keyStart = keyProps.end;
			const keyNode = key ? composeNode(ctx, key, keyProps, onError) : composeEmptyNode(ctx, keyStart, start, null, keyProps, onError);
			if (ctx.schema.compat) flowIndentCheck(bm.indent, key, onError);
			ctx.atKey = false;
			if (mapIncludes(ctx, map.items, keyNode)) onError(keyStart, "DUPLICATE_KEY", "Map keys must be unique");
			const valueProps = resolveProps(sep ?? [], {
				indicator: "map-value-ind",
				next: value,
				offset: keyNode.range[2],
				onError,
				parentIndent: bm.indent,
				startOnNewline: !key || key.type === "block-scalar"
			});
			offset = valueProps.end;
			if (valueProps.found) {
				if (implicitKey) {
					if (value?.type === "block-map" && !valueProps.hasNewline) onError(offset, "BLOCK_AS_IMPLICIT_KEY", "Nested mappings are not allowed in compact mappings");
					if (ctx.options.strict && keyProps.start < valueProps.found.offset - 1024) onError(keyNode.range, "KEY_OVER_1024_CHARS", "The : indicator must be at most 1024 chars after the start of an implicit block mapping key");
				}
				const valueNode = value ? composeNode(ctx, value, valueProps, onError) : composeEmptyNode(ctx, offset, sep, null, valueProps, onError);
				if (ctx.schema.compat) flowIndentCheck(bm.indent, value, onError);
				offset = valueNode.range[2];
				const pair = new Pair(keyNode, valueNode);
				if (ctx.options.keepSourceTokens) pair.srcToken = collItem;
				map.items.push(pair);
			} else {
				if (implicitKey) onError(keyNode.range, "MISSING_CHAR", "Implicit map keys need to be followed by map values");
				if (valueProps.comment) {
					if (keyNode.comment) keyNode.comment += "\n" + valueProps.comment;
					else keyNode.comment = valueProps.comment;
				}
				const pair = new Pair(keyNode);
				if (ctx.options.keepSourceTokens) pair.srcToken = collItem;
				map.items.push(pair);
			}
		}
		if (commentEnd && commentEnd < offset) onError(commentEnd, "IMPOSSIBLE", "Map comment with trailing content");
		map.range = [
			bm.offset,
			offset,
			commentEnd ?? offset
		];
		return map;
	}
	//#endregion
	//#region node_modules/yaml/browser/dist/compose/resolve-block-seq.js
	function resolveBlockSeq({ composeNode, composeEmptyNode }, ctx, bs, onError, tag) {
		const seq = new ((tag?.nodeClass) ?? YAMLSeq)(ctx.schema);
		if (ctx.atRoot) ctx.atRoot = false;
		if (ctx.atKey) ctx.atKey = false;
		let offset = bs.offset;
		let commentEnd = null;
		for (const { start, value } of bs.items) {
			const props = resolveProps(start, {
				indicator: "seq-item-ind",
				next: value,
				offset,
				onError,
				parentIndent: bs.indent,
				startOnNewline: true
			});
			if (!props.found) {
				if (props.anchor || props.tag || value) {
					if (value?.type === "block-seq") onError(props.end, "BAD_INDENT", "All sequence items must start at the same column");
					else onError(offset, "MISSING_CHAR", "Sequence item without - indicator");
				} else {
					commentEnd = props.end;
					if (props.comment) seq.comment = props.comment;
					continue;
				}
			}
			const node = value ? composeNode(ctx, value, props, onError) : composeEmptyNode(ctx, props.end, start, null, props, onError);
			if (ctx.schema.compat) flowIndentCheck(bs.indent, value, onError);
			offset = node.range[2];
			seq.items.push(node);
		}
		seq.range = [
			bs.offset,
			offset,
			commentEnd ?? offset
		];
		return seq;
	}
	//#endregion
	//#region node_modules/yaml/browser/dist/compose/resolve-end.js
	function resolveEnd(end, offset, reqSpace, onError) {
		let comment = "";
		if (end) {
			let hasSpace = false;
			let sep = "";
			for (const token of end) {
				const { source, type } = token;
				switch (type) {
					case "space":
						hasSpace = true;
						break;
					case "comment": {
						if (reqSpace && !hasSpace) onError(token, "MISSING_CHAR", "Comments must be separated from other tokens by white space characters");
						const cb = source.substring(1) || " ";
						if (!comment) comment = cb;
						else comment += sep + cb;
						sep = "";
						break;
					}
					case "newline":
						if (comment) sep += source;
						hasSpace = true;
						break;
					default: onError(token, "UNEXPECTED_TOKEN", `Unexpected ${type} at node end`);
				}
				offset += source.length;
			}
		}
		return {
			comment,
			offset
		};
	}
	//#endregion
	//#region node_modules/yaml/browser/dist/compose/resolve-flow-collection.js
	const blockMsg = "Block collections are not allowed within flow collections";
	const isBlock = (token) => token && (token.type === "block-map" || token.type === "block-seq");
	function resolveFlowCollection({ composeNode, composeEmptyNode }, ctx, fc, onError, tag) {
		const isMap = fc.start.source === "{";
		const fcName = isMap ? "flow map" : "flow sequence";
		const coll = new ((tag?.nodeClass) ?? (isMap ? YAMLMap : YAMLSeq))(ctx.schema);
		coll.flow = true;
		const atRoot = ctx.atRoot;
		if (atRoot) ctx.atRoot = false;
		if (ctx.atKey) ctx.atKey = false;
		let offset = fc.offset + fc.start.source.length;
		for (let i = 0; i < fc.items.length; ++i) {
			const collItem = fc.items[i];
			const { start, key, sep, value } = collItem;
			const props = resolveProps(start, {
				flow: fcName,
				indicator: "explicit-key-ind",
				next: key ?? sep?.[0],
				offset,
				onError,
				parentIndent: fc.indent,
				startOnNewline: false
			});
			if (!props.found) {
				if (!props.anchor && !props.tag && !sep && !value) {
					if (i === 0 && props.comma) onError(props.comma, "UNEXPECTED_TOKEN", `Unexpected , in ${fcName}`);
					else if (i < fc.items.length - 1) onError(props.start, "UNEXPECTED_TOKEN", `Unexpected empty item in ${fcName}`);
					if (props.comment) {
						if (coll.comment) coll.comment += "\n" + props.comment;
						else coll.comment = props.comment;
					}
					offset = props.end;
					continue;
				}
				if (!isMap && ctx.options.strict && containsNewline(key)) onError(key, "MULTILINE_IMPLICIT_KEY", "Implicit keys of flow sequence pairs need to be on a single line");
			}
			if (i === 0) {
				if (props.comma) onError(props.comma, "UNEXPECTED_TOKEN", `Unexpected , in ${fcName}`);
			} else {
				if (!props.comma) onError(props.start, "MISSING_CHAR", `Missing , between ${fcName} items`);
				if (props.comment) {
					let prevItemComment = "";
					loop: for (const st of start) switch (st.type) {
						case "comma":
						case "space": break;
						case "comment":
							prevItemComment = st.source.substring(1);
							break loop;
						default: break loop;
					}
					if (prevItemComment) {
						let prev = coll.items[coll.items.length - 1];
						if (isPair(prev)) prev = prev.value ?? prev.key;
						if (prev.comment) prev.comment += "\n" + prevItemComment;
						else prev.comment = prevItemComment;
						props.comment = props.comment.substring(prevItemComment.length + 1);
					}
				}
			}
			if (!isMap && !sep && !props.found) {
				const valueNode = value ? composeNode(ctx, value, props, onError) : composeEmptyNode(ctx, props.end, sep, null, props, onError);
				coll.items.push(valueNode);
				offset = valueNode.range[2];
				if (isBlock(value)) onError(valueNode.range, "BLOCK_IN_FLOW", blockMsg);
			} else {
				ctx.atKey = true;
				const keyStart = props.end;
				const keyNode = key ? composeNode(ctx, key, props, onError) : composeEmptyNode(ctx, keyStart, start, null, props, onError);
				if (isBlock(key)) onError(keyNode.range, "BLOCK_IN_FLOW", blockMsg);
				ctx.atKey = false;
				const valueProps = resolveProps(sep ?? [], {
					flow: fcName,
					indicator: "map-value-ind",
					next: value,
					offset: keyNode.range[2],
					onError,
					parentIndent: fc.indent,
					startOnNewline: false
				});
				if (valueProps.found) {
					if (!isMap && !props.found && ctx.options.strict) {
						if (sep) for (const st of sep) {
							if (st === valueProps.found) break;
							if (st.type === "newline") {
								onError(st, "MULTILINE_IMPLICIT_KEY", "Implicit keys of flow sequence pairs need to be on a single line");
								break;
							}
						}
						if (props.start < valueProps.found.offset - 1024) onError(valueProps.found, "KEY_OVER_1024_CHARS", "The : indicator must be at most 1024 chars after the start of an implicit flow sequence key");
					}
				} else if (value) {
					if ("source" in value && value.source?.[0] === ":") onError(value, "MISSING_CHAR", `Missing space after : in ${fcName}`);
					else onError(valueProps.start, "MISSING_CHAR", `Missing , or : between ${fcName} items`);
				}
				const valueNode = value ? composeNode(ctx, value, valueProps, onError) : valueProps.found ? composeEmptyNode(ctx, valueProps.end, sep, null, valueProps, onError) : null;
				if (valueNode) {
					if (isBlock(value)) onError(valueNode.range, "BLOCK_IN_FLOW", blockMsg);
				} else if (valueProps.comment) {
					if (keyNode.comment) keyNode.comment += "\n" + valueProps.comment;
					else keyNode.comment = valueProps.comment;
				}
				const pair = new Pair(keyNode, valueNode);
				if (ctx.options.keepSourceTokens) pair.srcToken = collItem;
				if (isMap) {
					const map = coll;
					if (mapIncludes(ctx, map.items, keyNode)) onError(keyStart, "DUPLICATE_KEY", "Map keys must be unique");
					map.items.push(pair);
				} else {
					const map = new YAMLMap(ctx.schema);
					map.flow = true;
					map.items.push(pair);
					const endRange = (valueNode ?? keyNode).range;
					map.range = [
						keyNode.range[0],
						endRange[1],
						endRange[2]
					];
					coll.items.push(map);
				}
				offset = valueNode ? valueNode.range[2] : valueProps.end;
			}
		}
		const expectedEnd = isMap ? "}" : "]";
		const [ce, ...ee] = fc.end;
		let cePos = offset;
		if (ce?.source === expectedEnd) cePos = ce.offset + ce.source.length;
		else {
			const name = fcName[0].toUpperCase() + fcName.substring(1);
			const msg = atRoot ? `${name} must end with a ${expectedEnd}` : `${name} in block collection must be sufficiently indented and end with a ${expectedEnd}`;
			onError(offset, atRoot ? "MISSING_CHAR" : "BAD_INDENT", msg);
			if (ce && ce.source.length !== 1) ee.unshift(ce);
		}
		if (ee.length > 0) {
			const end = resolveEnd(ee, cePos, ctx.options.strict, onError);
			if (end.comment) {
				if (coll.comment) coll.comment += "\n" + end.comment;
				else coll.comment = end.comment;
			}
			coll.range = [
				fc.offset,
				cePos,
				end.offset
			];
		} else coll.range = [
			fc.offset,
			cePos,
			cePos
		];
		return coll;
	}
	//#endregion
	//#region node_modules/yaml/browser/dist/compose/compose-collection.js
	function resolveCollection(CN, ctx, token, onError, tagName, tag) {
		const coll = token.type === "block-map" ? resolveBlockMap(CN, ctx, token, onError, tag) : token.type === "block-seq" ? resolveBlockSeq(CN, ctx, token, onError, tag) : resolveFlowCollection(CN, ctx, token, onError, tag);
		const Coll = coll.constructor;
		if (tagName === "!" || tagName === Coll.tagName) {
			coll.tag = Coll.tagName;
			return coll;
		}
		if (tagName) coll.tag = tagName;
		return coll;
	}
	function composeCollection(CN, ctx, token, props, onError) {
		const tagToken = props.tag;
		const tagName = !tagToken ? null : ctx.directives.tagName(tagToken.source, (msg) => onError(tagToken, "TAG_RESOLVE_FAILED", msg));
		if (token.type === "block-seq") {
			const { anchor, newlineAfterProp: nl } = props;
			const lastProp = anchor && tagToken ? anchor.offset > tagToken.offset ? anchor : tagToken : anchor ?? tagToken;
			if (lastProp && (!nl || nl.offset < lastProp.offset)) onError(lastProp, "MISSING_CHAR", "Missing newline after block sequence props");
		}
		const expType = token.type === "block-map" ? "map" : token.type === "block-seq" ? "seq" : token.start.source === "{" ? "map" : "seq";
		if (!tagToken || !tagName || tagName === "!" || tagName === YAMLMap.tagName && expType === "map" || tagName === YAMLSeq.tagName && expType === "seq") return resolveCollection(CN, ctx, token, onError, tagName);
		let tag = ctx.schema.tags.find((t) => t.tag === tagName && t.collection === expType);
		if (!tag) {
			const kt = ctx.schema.knownTags[tagName];
			if (kt?.collection === expType) {
				ctx.schema.tags.push(Object.assign({}, kt, { default: false }));
				tag = kt;
			} else {
				if (kt) onError(tagToken, "BAD_COLLECTION_TYPE", `${kt.tag} used for ${expType} collection, but expects ${kt.collection ?? "scalar"}`, true);
				else onError(tagToken, "TAG_RESOLVE_FAILED", `Unresolved tag: ${tagName}`, true);
				return resolveCollection(CN, ctx, token, onError, tagName);
			}
		}
		const coll = resolveCollection(CN, ctx, token, onError, tagName, tag);
		const res = tag.resolve?.(coll, (msg) => onError(tagToken, "TAG_RESOLVE_FAILED", msg), ctx.options) ?? coll;
		const node = isNode(res) ? res : new Scalar(res);
		node.range = coll.range;
		node.tag = tagName;
		if (tag?.format) node.format = tag.format;
		return node;
	}
	//#endregion
	//#region node_modules/yaml/browser/dist/compose/resolve-block-scalar.js
	function resolveBlockScalar(ctx, scalar, onError) {
		const start = scalar.offset;
		const header = parseBlockScalarHeader(scalar, ctx.options.strict, onError);
		if (!header) return {
			value: "",
			type: null,
			comment: "",
			range: [
				start,
				start,
				start
			]
		};
		const type = header.mode === ">" ? Scalar.BLOCK_FOLDED : Scalar.BLOCK_LITERAL;
		const lines = scalar.source ? splitLines(scalar.source) : [];
		let chompStart = lines.length;
		for (let i = lines.length - 1; i >= 0; --i) {
			const content = lines[i][1];
			if (content === "" || content === "\r") chompStart = i;
			else break;
		}
		if (chompStart === 0) {
			const value = header.chomp === "+" && lines.length > 0 ? "\n".repeat(Math.max(1, lines.length - 1)) : "";
			let end = start + header.length;
			if (scalar.source) end += scalar.source.length;
			return {
				value,
				type,
				comment: header.comment,
				range: [
					start,
					end,
					end
				]
			};
		}
		let trimIndent = scalar.indent + header.indent;
		let offset = scalar.offset + header.length;
		let contentStart = 0;
		for (let i = 0; i < chompStart; ++i) {
			const [indent, content] = lines[i];
			if (content === "" || content === "\r") {
				if (header.indent === 0 && indent.length > trimIndent) trimIndent = indent.length;
			} else {
				if (indent.length < trimIndent) onError(offset + indent.length, "MISSING_CHAR", "Block scalars with more-indented leading empty lines must use an explicit indentation indicator");
				if (header.indent === 0) trimIndent = indent.length;
				contentStart = i;
				if (trimIndent === 0 && !ctx.atRoot) onError(offset, "BAD_INDENT", "Block scalar values in collections must be indented");
				break;
			}
			offset += indent.length + content.length + 1;
		}
		for (let i = lines.length - 1; i >= chompStart; --i) if (lines[i][0].length > trimIndent) chompStart = i + 1;
		let value = "";
		let sep = "";
		let prevMoreIndented = false;
		for (let i = 0; i < contentStart; ++i) value += lines[i][0].slice(trimIndent) + "\n";
		for (let i = contentStart; i < chompStart; ++i) {
			let [indent, content] = lines[i];
			offset += indent.length + content.length + 1;
			const crlf = content[content.length - 1] === "\r";
			if (crlf) content = content.slice(0, -1);
			/* istanbul ignore if already caught in lexer */
			if (content && indent.length < trimIndent) {
				const message = `Block scalar lines must not be less indented than their ${header.indent ? "explicit indentation indicator" : "first line"}`;
				onError(offset - content.length - (crlf ? 2 : 1), "BAD_INDENT", message);
				indent = "";
			}
			if (type === Scalar.BLOCK_LITERAL) {
				value += sep + indent.slice(trimIndent) + content;
				sep = "\n";
			} else if (indent.length > trimIndent || content[0] === "	") {
				if (sep === " ") sep = "\n";
				else if (!prevMoreIndented && sep === "\n") sep = "\n\n";
				value += sep + indent.slice(trimIndent) + content;
				sep = "\n";
				prevMoreIndented = true;
			} else if (content === "") {
				if (sep === "\n") value += "\n";
				else sep = "\n";
			} else {
				value += sep + content;
				sep = " ";
				prevMoreIndented = false;
			}
		}
		switch (header.chomp) {
			case "-": break;
			case "+":
				for (let i = chompStart; i < lines.length; ++i) value += "\n" + lines[i][0].slice(trimIndent);
				if (value[value.length - 1] !== "\n") value += "\n";
				break;
			default: value += "\n";
		}
		const end = start + header.length + scalar.source.length;
		return {
			value,
			type,
			comment: header.comment,
			range: [
				start,
				end,
				end
			]
		};
	}
	function parseBlockScalarHeader({ offset, props }, strict, onError) {
		/* istanbul ignore if should not happen */
		if (props[0].type !== "block-scalar-header") {
			onError(props[0], "IMPOSSIBLE", "Block scalar header not found");
			return null;
		}
		const { source } = props[0];
		const mode = source[0];
		let indent = 0;
		let chomp = "";
		let error = -1;
		for (let i = 1; i < source.length; ++i) {
			const ch = source[i];
			if (!chomp && (ch === "-" || ch === "+")) chomp = ch;
			else {
				const n = Number(ch);
				if (!indent && n) indent = n;
				else if (error === -1) error = offset + i;
			}
		}
		if (error !== -1) onError(error, "UNEXPECTED_TOKEN", `Block scalar header includes extra characters: ${source}`);
		let hasSpace = false;
		let comment = "";
		let length = source.length;
		for (let i = 1; i < props.length; ++i) {
			const token = props[i];
			switch (token.type) {
				case "space": hasSpace = true;
				case "newline":
					length += token.source.length;
					break;
				case "comment":
					if (strict && !hasSpace) onError(token, "MISSING_CHAR", "Comments must be separated from other tokens by white space characters");
					length += token.source.length;
					comment = token.source.substring(1);
					break;
				case "error":
					onError(token, "UNEXPECTED_TOKEN", token.message);
					length += token.source.length;
					break;
				/* istanbul ignore next should not happen */
				default: {
					onError(token, "UNEXPECTED_TOKEN", `Unexpected token in block scalar header: ${token.type}`);
					const ts = token.source;
					if (ts && typeof ts === "string") length += ts.length;
				}
			}
		}
		return {
			mode,
			indent,
			chomp,
			comment,
			length
		};
	}
	/** @returns Array of lines split up as `[indent, content]` */
	function splitLines(source) {
		const split = source.split(/\n( *)/);
		const first = split[0];
		const m = first.match(/^( *)/);
		const lines = [m?.[1] ? [m[1], first.slice(m[1].length)] : ["", first]];
		for (let i = 1; i < split.length; i += 2) lines.push([split[i], split[i + 1]]);
		return lines;
	}
	//#endregion
	//#region node_modules/yaml/browser/dist/compose/resolve-flow-scalar.js
	function resolveFlowScalar(scalar, strict, onError) {
		const { offset, type, source, end } = scalar;
		let _type;
		let value;
		const _onError = (rel, code, msg) => onError(offset + rel, code, msg);
		switch (type) {
			case "scalar":
				_type = Scalar.PLAIN;
				value = plainValue(source, _onError);
				break;
			case "single-quoted-scalar":
				_type = Scalar.QUOTE_SINGLE;
				value = singleQuotedValue(source, _onError);
				break;
			case "double-quoted-scalar":
				_type = Scalar.QUOTE_DOUBLE;
				value = doubleQuotedValue(source, _onError);
				break;
			/* istanbul ignore next should not happen */
			default:
				onError(scalar, "UNEXPECTED_TOKEN", `Expected a flow scalar value, but found: ${type}`);
				return {
					value: "",
					type: null,
					comment: "",
					range: [
						offset,
						offset + source.length,
						offset + source.length
					]
				};
		}
		const valueEnd = offset + source.length;
		const re = resolveEnd(end, valueEnd, strict, onError);
		return {
			value,
			type: _type,
			comment: re.comment,
			range: [
				offset,
				valueEnd,
				re.offset
			]
		};
	}
	function plainValue(source, onError) {
		let badChar = "";
		switch (source[0]) {
			/* istanbul ignore next should not happen */
			case "	":
				badChar = "a tab character";
				break;
			case ",":
				badChar = "flow indicator character ,";
				break;
			case "%":
				badChar = "directive indicator character %";
				break;
			case "|":
			case ">":
				badChar = `block scalar indicator ${source[0]}`;
				break;
			case "@":
			case "`": badChar = `reserved character ${source[0]}`;
		}
		if (badChar) onError(0, "BAD_SCALAR_START", `Plain value cannot start with ${badChar}`);
		return unfoldLines(source);
	}
	function singleQuotedValue(source, onError) {
		if (source[source.length - 1] !== "'" || source.length === 1) onError(source.length, "MISSING_CHAR", "Missing closing 'quote");
		return unfoldLines(source.slice(1, -1)).replace(/''/g, "'");
	}
	function unfoldLines(source) {
		const line = /(.*?)\r?\n/sy;
		let match = line.exec(source);
		if (!match) return source;
		/**
		* The negative lookbehinds in these RegExps are to
		* prevent causing a polynomial search time in certain cases.
		*
		* The try-catch is for Safari < 16.4 and other old browsers:
		* https://caniuse.com/js-regexp-lookbehind
		*/
		let trimEnd, trimBoth;
		try {
			trimEnd = new RegExp("(?<![ 	])[ 	]+$");
			trimBoth = new RegExp("^[ 	]+|(?<![ 	])[ 	]+$", "g");
		} catch {
			trimEnd = /[ \t]+$/;
			trimBoth = /^[ \t]+|[ \t]+$/g;
		}
		let res = match[1].replace(trimEnd, "");
		let sep = " ";
		let pos = line.lastIndex;
		while (match = line.exec(source)) {
			const lm = match[1].replace(trimBoth, "");
			if (lm === "") {
				if (sep === "\n") res += sep;
				else sep = "\n";
			} else {
				res += sep + lm;
				sep = " ";
			}
			pos = line.lastIndex;
		}
		const last = /[ \t]*(.*)/sy;
		last.lastIndex = pos;
		match = last.exec(source);
		return res + sep + (match?.[1] ?? "");
	}
	function doubleQuotedValue(source, onError) {
		let res = "";
		for (let i = 1; i < source.length - 1; ++i) {
			const ch = source[i];
			if (ch === "\r" && source[i + 1] === "\n") continue;
			if (ch === "\n") {
				const { fold, offset } = foldNewline(source, i);
				res += fold;
				i = offset;
			} else if (ch === "\\") {
				let next = source[++i];
				const cc = escapeCodes[next];
				if (cc) res += cc;
				else if (next === "\n") {
					next = source[i + 1];
					while (next === " " || next === "	") next = source[++i + 1];
				} else if (next === "\r" && source[i + 1] === "\n") {
					next = source[++i + 1];
					while (next === " " || next === "	") next = source[++i + 1];
				} else if (next === "x" || next === "u" || next === "U") {
					const length = next === "x" ? 2 : next === "u" ? 4 : 8;
					res += parseCharCode(source, i + 1, length, onError);
					i += length;
				} else {
					const raw = source.substr(i - 1, 2);
					onError(i - 1, "BAD_DQ_ESCAPE", `Invalid escape sequence ${raw}`);
					res += raw;
				}
			} else if (ch === " " || ch === "	") {
				const wsStart = i;
				let next = source[i + 1];
				while (next === " " || next === "	") next = source[++i + 1];
				if (next !== "\n" && !(next === "\r" && source[i + 2] === "\n")) res += i > wsStart ? source.slice(wsStart, i + 1) : ch;
			} else res += ch;
		}
		if (source[source.length - 1] !== "\"" || source.length === 1) onError(source.length, "MISSING_CHAR", "Missing closing \"quote");
		return res;
	}
	/**
	* Fold a single newline into a space, multiple newlines to N - 1 newlines.
	* Presumes `source[offset] === '\n'`
	*/
	function foldNewline(source, offset) {
		let fold = "";
		let ch = source[offset + 1];
		while (ch === " " || ch === "	" || ch === "\n" || ch === "\r") {
			if (ch === "\r" && source[offset + 2] !== "\n") break;
			if (ch === "\n") fold += "\n";
			offset += 1;
			ch = source[offset + 1];
		}
		if (!fold) fold = " ";
		return {
			fold,
			offset
		};
	}
	const escapeCodes = {
		"0": "\0",
		a: "\x07",
		b: "\b",
		e: "\x1B",
		f: "\f",
		n: "\n",
		r: "\r",
		t: "	",
		v: "\v",
		N: "",
		_: "\xA0",
		L: "\u2028",
		P: "\u2029",
		" ": " ",
		"\"": "\"",
		"/": "/",
		"\\": "\\",
		"	": "	"
	};
	function parseCharCode(source, offset, length, onError) {
		const cc = source.substr(offset, length);
		const code = cc.length === length && /^[0-9a-fA-F]+$/.test(cc) ? parseInt(cc, 16) : NaN;
		try {
			return String.fromCodePoint(code);
		} catch {
			const raw = source.substr(offset - 2, length + 2);
			onError(offset - 2, "BAD_DQ_ESCAPE", `Invalid escape sequence ${raw}`);
			return raw;
		}
	}
	//#endregion
	//#region node_modules/yaml/browser/dist/compose/compose-scalar.js
	function composeScalar(ctx, token, tagToken, onError) {
		const { value, type, comment, range } = token.type === "block-scalar" ? resolveBlockScalar(ctx, token, onError) : resolveFlowScalar(token, ctx.options.strict, onError);
		const tagName = tagToken ? ctx.directives.tagName(tagToken.source, (msg) => onError(tagToken, "TAG_RESOLVE_FAILED", msg)) : null;
		let tag;
		if (ctx.options.stringKeys && ctx.atKey) tag = ctx.schema[SCALAR$1];
		else if (tagName) tag = findScalarTagByName(ctx.schema, value, tagName, tagToken, onError);
		else if (token.type === "scalar") tag = findScalarTagByTest(ctx, value, token, onError);
		else tag = ctx.schema[SCALAR$1];
		let scalar;
		try {
			const res = tag.resolve(value, (msg) => onError(tagToken ?? token, "TAG_RESOLVE_FAILED", msg), ctx.options);
			scalar = isScalar(res) ? res : new Scalar(res);
		} catch (error) {
			const msg = error instanceof Error ? error.message : String(error);
			onError(tagToken ?? token, "TAG_RESOLVE_FAILED", msg);
			scalar = new Scalar(value);
		}
		scalar.range = range;
		scalar.source = value;
		if (type) scalar.type = type;
		if (tagName) scalar.tag = tagName;
		if (tag.format) scalar.format = tag.format;
		if (comment) scalar.comment = comment;
		return scalar;
	}
	function findScalarTagByName(schema, value, tagName, tagToken, onError) {
		if (tagName === "!") return schema[SCALAR$1];
		const matchWithTest = [];
		for (const tag of schema.tags) if (!tag.collection && tag.tag === tagName) {
			if (tag.default && tag.test) matchWithTest.push(tag);
			else return tag;
		}
		for (const tag of matchWithTest) if (tag.test?.test(value)) return tag;
		const kt = schema.knownTags[tagName];
		if (kt && !kt.collection) {
			schema.tags.push(Object.assign({}, kt, {
				default: false,
				test: void 0
			}));
			return kt;
		}
		onError(tagToken, "TAG_RESOLVE_FAILED", `Unresolved tag: ${tagName}`, tagName !== "tag:yaml.org,2002:str");
		return schema[SCALAR$1];
	}
	function findScalarTagByTest({ atKey, directives, schema }, value, token, onError) {
		const tag = schema.tags.find((tag) => (tag.default === true || atKey && tag.default === "key") && tag.test?.test(value)) || schema[SCALAR$1];
		if (schema.compat) {
			const compat = schema.compat.find((tag) => tag.default && tag.test?.test(value)) ?? schema[SCALAR$1];
			if (tag.tag !== compat.tag) onError(token, "TAG_RESOLVE_FAILED", `Value may be parsed as either ${directives.tagString(tag.tag)} or ${directives.tagString(compat.tag)}`, true);
		}
		return tag;
	}
	//#endregion
	//#region node_modules/yaml/browser/dist/compose/util-empty-scalar-position.js
	function emptyScalarPosition(offset, before, pos) {
		if (before) {
			pos ?? (pos = before.length);
			for (let i = pos - 1; i >= 0; --i) {
				let st = before[i];
				switch (st.type) {
					case "space":
					case "comment":
					case "newline":
						offset -= st.source.length;
						continue;
				}
				st = before[++i];
				while (st?.type === "space") {
					offset += st.source.length;
					st = before[++i];
				}
				break;
			}
		}
		return offset;
	}
	//#endregion
	//#region node_modules/yaml/browser/dist/compose/compose-node.js
	const CN = {
		composeNode,
		composeEmptyNode
	};
	function composeNode(ctx, token, props, onError) {
		const atKey = ctx.atKey;
		const { spaceBefore, comment, anchor, tag } = props;
		let node;
		let isSrcToken = true;
		switch (token.type) {
			case "alias":
				node = composeAlias(ctx, token, onError);
				if (anchor || tag) onError(token, "ALIAS_PROPS", "An alias node must not specify any properties");
				break;
			case "scalar":
			case "single-quoted-scalar":
			case "double-quoted-scalar":
			case "block-scalar":
				node = composeScalar(ctx, token, tag, onError);
				if (anchor) node.anchor = anchor.source.substring(1);
				break;
			case "block-map":
			case "block-seq":
			case "flow-collection":
				try {
					node = composeCollection(CN, ctx, token, props, onError);
					if (anchor) node.anchor = anchor.source.substring(1);
				} catch (error) {
					onError(token, "RESOURCE_EXHAUSTION", error instanceof Error ? error.message : String(error));
				}
				break;
			default:
				onError(token, "UNEXPECTED_TOKEN", token.type === "error" ? token.message : `Unsupported token (type: ${token.type})`);
				isSrcToken = false;
		}
		node ?? (node = composeEmptyNode(ctx, token.offset, void 0, null, props, onError));
		if (anchor && node.anchor === "") onError(anchor, "BAD_ALIAS", "Anchor cannot be an empty string");
		if (atKey && ctx.options.stringKeys && (!isScalar(node) || typeof node.value !== "string" || node.tag && node.tag !== "tag:yaml.org,2002:str")) onError(tag ?? token, "NON_STRING_KEY", "With stringKeys, all keys must be strings");
		if (spaceBefore) node.spaceBefore = true;
		if (comment) {
			if (token.type === "scalar" && token.source === "") node.comment = comment;
			else node.commentBefore = comment;
		}
		if (ctx.options.keepSourceTokens && isSrcToken) node.srcToken = token;
		return node;
	}
	function composeEmptyNode(ctx, offset, before, pos, { spaceBefore, comment, anchor, tag, end }, onError) {
		const node = composeScalar(ctx, {
			type: "scalar",
			offset: emptyScalarPosition(offset, before, pos),
			indent: -1,
			source: ""
		}, tag, onError);
		if (anchor) {
			node.anchor = anchor.source.substring(1);
			if (node.anchor === "") onError(anchor, "BAD_ALIAS", "Anchor cannot be an empty string");
		}
		if (spaceBefore) node.spaceBefore = true;
		if (comment) {
			node.comment = comment;
			node.range[2] = end;
		}
		return node;
	}
	function composeAlias({ options }, { offset, source, end }, onError) {
		const alias = new Alias(source.substring(1));
		if (alias.source === "") onError(offset, "BAD_ALIAS", "Alias cannot be an empty string");
		if (alias.source.endsWith(":")) onError(offset + source.length - 1, "BAD_ALIAS", "Alias ending in : is ambiguous", true);
		const valueEnd = offset + source.length;
		const re = resolveEnd(end, valueEnd, options.strict, onError);
		alias.range = [
			offset,
			valueEnd,
			re.offset
		];
		if (re.comment) alias.comment = re.comment;
		return alias;
	}
	//#endregion
	//#region node_modules/yaml/browser/dist/compose/compose-doc.js
	function composeDoc(options, directives, { offset, start, value, end }, onError) {
		const doc = new Document(void 0, Object.assign({ _directives: directives }, options));
		const ctx = {
			atKey: false,
			atRoot: true,
			directives: doc.directives,
			options: doc.options,
			schema: doc.schema
		};
		const props = resolveProps(start, {
			indicator: "doc-start",
			next: value ?? end?.[0],
			offset,
			onError,
			parentIndent: 0,
			startOnNewline: true
		});
		if (props.found) {
			doc.directives.docStart = true;
			if (value && (value.type === "block-map" || value.type === "block-seq") && !props.hasNewline) onError(props.end, "MISSING_CHAR", "Block collection cannot start on same line with directives-end marker");
		}
		doc.contents = value ? composeNode(ctx, value, props, onError) : composeEmptyNode(ctx, props.end, start, null, props, onError);
		const contentEnd = doc.contents.range[2];
		const re = resolveEnd(end, contentEnd, false, onError);
		if (re.comment) doc.comment = re.comment;
		doc.range = [
			offset,
			contentEnd,
			re.offset
		];
		return doc;
	}
	//#endregion
	//#region node_modules/yaml/browser/dist/compose/composer.js
	function getErrorPos(src) {
		if (typeof src === "number") return [src, src + 1];
		if (Array.isArray(src)) return src.length === 2 ? src : [src[0], src[1]];
		const { offset, source } = src;
		return [offset, offset + (typeof source === "string" ? source.length : 1)];
	}
	function parsePrelude(prelude) {
		let comment = "";
		let atComment = false;
		let afterEmptyLine = false;
		for (let i = 0; i < prelude.length; ++i) {
			const source = prelude[i];
			switch (source[0]) {
				case "#":
					comment += (comment === "" ? "" : afterEmptyLine ? "\n\n" : "\n") + (source.substring(1) || " ");
					atComment = true;
					afterEmptyLine = false;
					break;
				case "%":
					if (prelude[i + 1]?.[0] !== "#") i += 1;
					atComment = false;
					break;
				default:
					if (!atComment) afterEmptyLine = true;
					atComment = false;
			}
		}
		return {
			comment,
			afterEmptyLine
		};
	}
	/**
	* Compose a stream of CST nodes into a stream of YAML Documents.
	*
	* ```ts
	* import { Composer, Parser } from 'yaml'
	*
	* const src: string = ...
	* const tokens = new Parser().parse(src)
	* const docs = new Composer().compose(tokens)
	* ```
	*/
	var Composer = class {
		constructor(options = {}) {
			this.doc = null;
			this.atDirectives = false;
			this.prelude = [];
			this.errors = [];
			this.warnings = [];
			this.onError = (source, code, message, warning) => {
				const pos = getErrorPos(source);
				if (warning) this.warnings.push(new YAMLWarning(pos, code, message));
				else this.errors.push(new YAMLParseError(pos, code, message));
			};
			this.directives = new Directives({ version: options.version || "1.2" });
			this.options = options;
		}
		decorate(doc, afterDoc) {
			const { comment, afterEmptyLine } = parsePrelude(this.prelude);
			if (comment) {
				const dc = doc.contents;
				if (afterDoc) doc.comment = doc.comment ? `${doc.comment}\n${comment}` : comment;
				else if (afterEmptyLine || doc.directives.docStart || !dc) doc.commentBefore = comment;
				else if (isCollection(dc) && !dc.flow && dc.items.length > 0) {
					let it = dc.items[0];
					if (isPair(it)) it = it.key;
					const cb = it.commentBefore;
					it.commentBefore = cb ? `${comment}\n${cb}` : comment;
				} else {
					const cb = dc.commentBefore;
					dc.commentBefore = cb ? `${comment}\n${cb}` : comment;
				}
			}
			if (afterDoc) {
				for (let i = 0; i < this.errors.length; ++i) doc.errors.push(this.errors[i]);
				for (let i = 0; i < this.warnings.length; ++i) doc.warnings.push(this.warnings[i]);
			} else {
				doc.errors = this.errors;
				doc.warnings = this.warnings;
			}
			this.prelude = [];
			this.errors = [];
			this.warnings = [];
		}
		/**
		* Current stream status information.
		*
		* Mostly useful at the end of input for an empty stream.
		*/
		streamInfo() {
			return {
				comment: parsePrelude(this.prelude).comment,
				directives: this.directives,
				errors: this.errors,
				warnings: this.warnings
			};
		}
		/**
		* Compose tokens into documents.
		*
		* @param forceDoc - If the stream contains no document, still emit a final document including any comments and directives that would be applied to a subsequent document.
		* @param endOffset - Should be set if `forceDoc` is also set, to set the document range end and to indicate errors correctly.
		*/
		*compose(tokens, forceDoc = false, endOffset = -1) {
			for (const token of tokens) yield* this.next(token);
			yield* this.end(forceDoc, endOffset);
		}
		/** Advance the composer by one CST token. */
		*next(token) {
			switch (token.type) {
				case "directive":
					this.directives.add(token.source, (offset, message, warning) => {
						const pos = getErrorPos(token);
						pos[0] += offset;
						this.onError(pos, "BAD_DIRECTIVE", message, warning);
					});
					this.prelude.push(token.source);
					this.atDirectives = true;
					break;
				case "document": {
					const doc = composeDoc(this.options, this.directives, token, this.onError);
					if (this.atDirectives && !doc.directives.docStart) this.onError(token, "MISSING_CHAR", "Missing directives-end/doc-start indicator line");
					this.decorate(doc, false);
					if (this.doc) yield this.doc;
					this.doc = doc;
					this.atDirectives = false;
					break;
				}
				case "byte-order-mark":
				case "space": break;
				case "comment":
				case "newline":
					this.prelude.push(token.source);
					break;
				case "error": {
					const msg = token.source ? `${token.message}: ${JSON.stringify(token.source)}` : token.message;
					const error = new YAMLParseError(getErrorPos(token), "UNEXPECTED_TOKEN", msg);
					if (this.atDirectives || !this.doc) this.errors.push(error);
					else this.doc.errors.push(error);
					break;
				}
				case "doc-end": {
					if (!this.doc) {
						this.errors.push(new YAMLParseError(getErrorPos(token), "UNEXPECTED_TOKEN", "Unexpected doc-end without preceding document"));
						break;
					}
					this.doc.directives.docEnd = true;
					const end = resolveEnd(token.end, token.offset + token.source.length, this.doc.options.strict, this.onError);
					this.decorate(this.doc, true);
					if (end.comment) {
						const dc = this.doc.comment;
						this.doc.comment = dc ? `${dc}\n${end.comment}` : end.comment;
					}
					this.doc.range[2] = end.offset;
					break;
				}
				default: this.errors.push(new YAMLParseError(getErrorPos(token), "UNEXPECTED_TOKEN", `Unsupported token ${token.type}`));
			}
		}
		/**
		* Call at end of input to yield any remaining document.
		*
		* @param forceDoc - If the stream contains no document, still emit a final document including any comments and directives that would be applied to a subsequent document.
		* @param endOffset - Should be set if `forceDoc` is also set, to set the document range end and to indicate errors correctly.
		*/
		*end(forceDoc = false, endOffset = -1) {
			if (this.doc) {
				this.decorate(this.doc, true);
				yield this.doc;
				this.doc = null;
			} else if (forceDoc) {
				const doc = new Document(void 0, Object.assign({ _directives: this.directives }, this.options));
				if (this.atDirectives) this.onError(endOffset, "MISSING_CHAR", "Missing directives-end indicator line");
				doc.range = [
					0,
					endOffset,
					endOffset
				];
				this.decorate(doc, false);
				yield doc;
			}
		}
	};
	//#endregion
	//#region node_modules/yaml/browser/dist/parse/cst-visit.js
	const BREAK = Symbol("break visit");
	const SKIP = Symbol("skip children");
	const REMOVE = Symbol("remove item");
	/**
	* Apply a visitor to a CST document or item.
	*
	* Walks through the tree (depth-first) starting from the root, calling a
	* `visitor` function with two arguments when entering each item:
	*   - `item`: The current item, which included the following members:
	*     - `start: SourceToken[]` – Source tokens before the key or value,
	*       possibly including its anchor or tag.
	*     - `key?: Token | null` – Set for pair values. May then be `null`, if
	*       the key before the `:` separator is empty.
	*     - `sep?: SourceToken[]` – Source tokens between the key and the value,
	*       which should include the `:` map value indicator if `value` is set.
	*     - `value?: Token` – The value of a sequence item, or of a map pair.
	*   - `path`: The steps from the root to the current node, as an array of
	*     `['key' | 'value', number]` tuples.
	*
	* The return value of the visitor may be used to control the traversal:
	*   - `undefined` (default): Do nothing and continue
	*   - `visit.SKIP`: Do not visit the children of this token, continue with
	*      next sibling
	*   - `visit.BREAK`: Terminate traversal completely
	*   - `visit.REMOVE`: Remove the current item, then continue with the next one
	*   - `number`: Set the index of the next step. This is useful especially if
	*     the index of the current token has changed.
	*   - `function`: Define the next visitor for this item. After the original
	*     visitor is called on item entry, next visitors are called after handling
	*     a non-empty `key` and when exiting the item.
	*/
	function visit(cst, visitor) {
		if ("type" in cst && cst.type === "document") cst = {
			start: cst.start,
			value: cst.value
		};
		_visit(Object.freeze([]), cst, visitor);
	}
	/** Terminate visit traversal completely */
	visit.BREAK = BREAK;
	/** Do not visit the children of the current item */
	visit.SKIP = SKIP;
	/** Remove the current item */
	visit.REMOVE = REMOVE;
	/** Find the item at `path` from `cst` as the root */
	visit.itemAtPath = (cst, path) => {
		let item = cst;
		for (const [field, index] of path) {
			const tok = item?.[field];
			if (tok && "items" in tok) item = tok.items[index];
			else return void 0;
		}
		return item;
	};
	/**
	* Get the immediate parent collection of the item at `path` from `cst` as the root.
	*
	* Throws an error if the collection is not found, which should never happen if the item itself exists.
	*/
	visit.parentCollection = (cst, path) => {
		const parent = visit.itemAtPath(cst, path.slice(0, -1));
		const field = path[path.length - 1][0];
		const coll = parent?.[field];
		if (coll && "items" in coll) return coll;
		throw new Error("Parent collection not found");
	};
	function _visit(path, item, visitor) {
		let ctrl = visitor(item, path);
		if (typeof ctrl === "symbol") return ctrl;
		for (const field of ["key", "value"]) {
			const token = item[field];
			if (token && "items" in token) {
				for (let i = 0; i < token.items.length; ++i) {
					const ci = _visit(Object.freeze(path.concat([[field, i]])), token.items[i], visitor);
					if (typeof ci === "number") i = ci - 1;
					else if (ci === BREAK) return BREAK;
					else if (ci === REMOVE) {
						token.items.splice(i, 1);
						i -= 1;
					}
				}
				if (typeof ctrl === "function" && field === "key") ctrl = ctrl(item, path);
			}
		}
		return typeof ctrl === "function" ? ctrl(item, path) : ctrl;
	}
	/** Identify the type of a lexer token. May return `null` for unknown tokens. */
	function tokenType(source) {
		switch (source) {
			case "﻿": return "byte-order-mark";
			case "": return "doc-mode";
			case "": return "flow-error-end";
			case "": return "scalar";
			case "---": return "doc-start";
			case "...": return "doc-end";
			case "":
			case "\n":
			case "\r\n": return "newline";
			case "-": return "seq-item-ind";
			case "?": return "explicit-key-ind";
			case ":": return "map-value-ind";
			case "{": return "flow-map-start";
			case "}": return "flow-map-end";
			case "[": return "flow-seq-start";
			case "]": return "flow-seq-end";
			case ",": return "comma";
		}
		switch (source[0]) {
			case " ":
			case "	": return "space";
			case "#": return "comment";
			case "%": return "directive-line";
			case "*": return "alias";
			case "&": return "anchor";
			case "!": return "tag";
			case "'": return "single-quoted-scalar";
			case "\"": return "double-quoted-scalar";
			case "|":
			case ">": return "block-scalar-header";
		}
		return null;
	}
	//#endregion
	//#region node_modules/yaml/browser/dist/parse/lexer.js
	function isEmpty(ch) {
		switch (ch) {
			case void 0:
			case " ":
			case "\n":
			case "\r":
			case "	": return true;
			default: return false;
		}
	}
	const hexDigits = /* @__PURE__ */ new Set("0123456789ABCDEFabcdef");
	const tagChars = /* @__PURE__ */ new Set("0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-#;/?:@&=+$_.!~*'()");
	const flowIndicatorChars = /* @__PURE__ */ new Set(",[]{}");
	const invalidAnchorChars = /* @__PURE__ */ new Set(" ,[]{}\n\r	");
	const isNotAnchorChar = (ch) => !ch || invalidAnchorChars.has(ch);
	/**
	* Splits an input string into lexical tokens, i.e. smaller strings that are
	* easily identifiable by `tokens.tokenType()`.
	*
	* Lexing starts always in a "stream" context. Incomplete input may be buffered
	* until a complete token can be emitted.
	*
	* In addition to slices of the original input, the following control characters
	* may also be emitted:
	*
	* - `\x02` (Start of Text): A document starts with the next token
	* - `\x18` (Cancel): Unexpected end of flow-mode (indicates an error)
	* - `\x1f` (Unit Separator): Next token is a scalar value
	* - `\u{FEFF}` (Byte order mark): Emitted separately outside documents
	*/
	var Lexer = class {
		constructor() {
			/**
			* Flag indicating whether the end of the current buffer marks the end of
			* all input
			*/
			this.atEnd = false;
			/**
			* Explicit indent set in block scalar header, as an offset from the current
			* minimum indent, so e.g. set to 1 from a header `|2+`. Set to -1 if not
			* explicitly set.
			*/
			this.blockScalarIndent = -1;
			/**
			* Block scalars that include a + (keep) chomping indicator in their header
			* include trailing empty lines, which are otherwise excluded from the
			* scalar's contents.
			*/
			this.blockScalarKeep = false;
			/** Current input */
			this.buffer = "";
			/**
			* Flag noting whether the map value indicator : can immediately follow this
			* node within a flow context.
			*/
			this.flowKey = false;
			/** Count of surrounding flow collection levels. */
			this.flowLevel = 0;
			/**
			* Minimum level of indentation required for next lines to be parsed as a
			* part of the current scalar value.
			*/
			this.indentNext = 0;
			/** Indentation level of the current line. */
			this.indentValue = 0;
			/** Position of the next \n character. */
			this.lineEndPos = null;
			/** Stores the state of the lexer if reaching the end of incpomplete input */
			this.next = null;
			/** A pointer to `buffer`; the current position of the lexer. */
			this.pos = 0;
		}
		/**
		* Generate YAML tokens from the `source` string. If `incomplete`,
		* a part of the last line may be left as a buffer for the next call.
		*
		* @returns A generator of lexical tokens
		*/
		*lex(source, incomplete = false) {
			if (source) {
				if (typeof source !== "string") throw TypeError("source is not a string");
				this.buffer = this.buffer ? this.buffer + source : source;
				this.lineEndPos = null;
			}
			this.atEnd = !incomplete;
			let next = this.next ?? "stream";
			while (next && (incomplete || this.hasChars(1))) next = yield* this.parseNext(next);
		}
		atLineEnd() {
			let i = this.pos;
			let ch = this.buffer[i];
			while (ch === " " || ch === "	") ch = this.buffer[++i];
			if (!ch || ch === "#" || ch === "\n") return true;
			if (ch === "\r") return this.buffer[i + 1] === "\n";
			return false;
		}
		charAt(n) {
			return this.buffer[this.pos + n];
		}
		continueScalar(offset) {
			let ch = this.buffer[offset];
			if (this.indentNext > 0) {
				let indent = 0;
				while (ch === " ") ch = this.buffer[++indent + offset];
				if (ch === "\r") {
					const next = this.buffer[indent + offset + 1];
					if (next === "\n" || !next && !this.atEnd) return offset + indent + 1;
				}
				return ch === "\n" || indent >= this.indentNext || !ch && !this.atEnd ? offset + indent : -1;
			}
			if (ch === "-" || ch === ".") {
				const dt = this.buffer.substr(offset, 3);
				if ((dt === "---" || dt === "...") && isEmpty(this.buffer[offset + 3])) return -1;
			}
			return offset;
		}
		getLine() {
			let end = this.lineEndPos;
			if (typeof end !== "number" || end !== -1 && end < this.pos) {
				end = this.buffer.indexOf("\n", this.pos);
				this.lineEndPos = end;
			}
			if (end === -1) return this.atEnd ? this.buffer.substring(this.pos) : null;
			if (this.buffer[end - 1] === "\r") end -= 1;
			return this.buffer.substring(this.pos, end);
		}
		hasChars(n) {
			return this.pos + n <= this.buffer.length;
		}
		setNext(state) {
			this.buffer = this.buffer.substring(this.pos);
			this.pos = 0;
			this.lineEndPos = null;
			this.next = state;
			return null;
		}
		peek(n) {
			return this.buffer.substr(this.pos, n);
		}
		*parseNext(next) {
			switch (next) {
				case "stream": return yield* this.parseStream();
				case "line-start": return yield* this.parseLineStart();
				case "block-start": return yield* this.parseBlockStart();
				case "doc": return yield* this.parseDocument();
				case "flow": return yield* this.parseFlowCollection();
				case "quoted-scalar": return yield* this.parseQuotedScalar();
				case "block-scalar": return yield* this.parseBlockScalar();
				case "plain-scalar": return yield* this.parsePlainScalar();
			}
		}
		*parseStream() {
			let line = this.getLine();
			if (line === null) return this.setNext("stream");
			if (line[0] === "﻿") {
				yield* this.pushCount(1);
				line = line.substring(1);
			}
			if (line[0] === "%") {
				let dirEnd = line.length;
				let cs = line.indexOf("#");
				while (cs !== -1) {
					const ch = line[cs - 1];
					if (ch === " " || ch === "	") {
						dirEnd = cs - 1;
						break;
					} else cs = line.indexOf("#", cs + 1);
				}
				while (true) {
					const ch = line[dirEnd - 1];
					if (ch === " " || ch === "	") dirEnd -= 1;
					else break;
				}
				const n = (yield* this.pushCount(dirEnd)) + (yield* this.pushSpaces(true));
				yield* this.pushCount(line.length - n);
				this.pushNewline();
				return "stream";
			}
			if (this.atLineEnd()) {
				const sp = yield* this.pushSpaces(true);
				yield* this.pushCount(line.length - sp);
				yield* this.pushNewline();
				return "stream";
			}
			yield "";
			return yield* this.parseLineStart();
		}
		*parseLineStart() {
			const ch = this.charAt(0);
			if (!ch && !this.atEnd) return this.setNext("line-start");
			if (ch === "-" || ch === ".") {
				if (!this.atEnd && !this.hasChars(4)) return this.setNext("line-start");
				const s = this.peek(3);
				if ((s === "---" || s === "...") && isEmpty(this.charAt(3))) {
					yield* this.pushCount(3);
					this.indentValue = 0;
					this.indentNext = 0;
					return s === "---" ? "doc" : "stream";
				}
			}
			this.indentValue = yield* this.pushSpaces(false);
			if (this.indentNext > this.indentValue && !isEmpty(this.charAt(1))) this.indentNext = this.indentValue;
			return yield* this.parseBlockStart();
		}
		*parseBlockStart() {
			const [ch0, ch1] = this.peek(2);
			if (!ch1 && !this.atEnd) return this.setNext("block-start");
			if ((ch0 === "-" || ch0 === "?" || ch0 === ":") && isEmpty(ch1)) {
				const n = (yield* this.pushCount(1)) + (yield* this.pushSpaces(true));
				this.indentNext = this.indentValue + 1;
				this.indentValue += n;
				return "block-start";
			}
			return "doc";
		}
		*parseDocument() {
			yield* this.pushSpaces(true);
			const line = this.getLine();
			if (line === null) return this.setNext("doc");
			let n = yield* this.pushIndicators();
			switch (line[n]) {
				case "#": yield* this.pushCount(line.length - n);
				case void 0:
					yield* this.pushNewline();
					return yield* this.parseLineStart();
				case "{":
				case "[":
					yield* this.pushCount(1);
					this.flowKey = false;
					this.flowLevel = 1;
					return "flow";
				case "}":
				case "]":
					yield* this.pushCount(1);
					return "doc";
				case "*":
					yield* this.pushUntil(isNotAnchorChar);
					return "doc";
				case "\"":
				case "'": return yield* this.parseQuotedScalar();
				case "|":
				case ">":
					n += yield* this.parseBlockScalarHeader();
					n += yield* this.pushSpaces(true);
					yield* this.pushCount(line.length - n);
					yield* this.pushNewline();
					return yield* this.parseBlockScalar();
				default: return yield* this.parsePlainScalar();
			}
		}
		*parseFlowCollection() {
			let nl, sp;
			let indent = -1;
			do {
				nl = yield* this.pushNewline();
				if (nl > 0) {
					sp = yield* this.pushSpaces(false);
					this.indentValue = indent = sp;
				} else sp = 0;
				sp += yield* this.pushSpaces(true);
			} while (nl + sp > 0);
			const line = this.getLine();
			if (line === null) return this.setNext("flow");
			if (indent !== -1 && indent < this.indentNext && line[0] !== "#" || indent === 0 && (line.startsWith("---") || line.startsWith("...")) && isEmpty(line[3])) {
				if (!(indent === this.indentNext - 1 && this.flowLevel === 1 && (line[0] === "]" || line[0] === "}"))) {
					this.flowLevel = 0;
					yield "";
					return yield* this.parseLineStart();
				}
			}
			let n = 0;
			while (line[n] === ",") {
				n += yield* this.pushCount(1);
				n += yield* this.pushSpaces(true);
				this.flowKey = false;
			}
			n += yield* this.pushIndicators();
			switch (line[n]) {
				case void 0: return "flow";
				case "#":
					yield* this.pushCount(line.length - n);
					return "flow";
				case "{":
				case "[":
					yield* this.pushCount(1);
					this.flowKey = false;
					this.flowLevel += 1;
					return "flow";
				case "}":
				case "]":
					yield* this.pushCount(1);
					this.flowKey = true;
					this.flowLevel -= 1;
					return this.flowLevel ? "flow" : "doc";
				case "*":
					yield* this.pushUntil(isNotAnchorChar);
					return "flow";
				case "\"":
				case "'":
					this.flowKey = true;
					return yield* this.parseQuotedScalar();
				case ":": {
					const next = this.charAt(1);
					if (this.flowKey || isEmpty(next) || next === ",") {
						this.flowKey = false;
						yield* this.pushCount(1);
						yield* this.pushSpaces(true);
						return "flow";
					}
				}
				default:
					this.flowKey = false;
					return yield* this.parsePlainScalar();
			}
		}
		*parseQuotedScalar() {
			const quote = this.charAt(0);
			let end = this.buffer.indexOf(quote, this.pos + 1);
			if (quote === "'") while (end !== -1 && this.buffer[end + 1] === "'") end = this.buffer.indexOf("'", end + 2);
			else while (end !== -1) {
				let n = 0;
				while (this.buffer[end - 1 - n] === "\\") n += 1;
				if (n % 2 === 0) break;
				end = this.buffer.indexOf("\"", end + 1);
			}
			const qb = this.buffer.substring(0, end);
			let nl = qb.indexOf("\n", this.pos);
			if (nl !== -1) {
				while (nl !== -1) {
					const cs = this.continueScalar(nl + 1);
					if (cs === -1) break;
					nl = qb.indexOf("\n", cs);
				}
				if (nl !== -1) end = nl - (qb[nl - 1] === "\r" ? 2 : 1);
			}
			if (end === -1) {
				if (!this.atEnd) return this.setNext("quoted-scalar");
				end = this.buffer.length;
			}
			yield* this.pushToIndex(end + 1, false);
			return this.flowLevel ? "flow" : "doc";
		}
		*parseBlockScalarHeader() {
			this.blockScalarIndent = -1;
			this.blockScalarKeep = false;
			let i = this.pos;
			while (true) {
				const ch = this.buffer[++i];
				if (ch === "+") this.blockScalarKeep = true;
				else if (ch > "0" && ch <= "9") this.blockScalarIndent = Number(ch) - 1;
				else if (ch !== "-") break;
			}
			return yield* this.pushUntil((ch) => isEmpty(ch) || ch === "#");
		}
		*parseBlockScalar() {
			let nl = this.pos - 1;
			let indent = 0;
			let ch;
			loop: for (let i = this.pos; ch = this.buffer[i]; ++i) switch (ch) {
				case " ":
					indent += 1;
					break;
				case "\n":
					nl = i;
					indent = 0;
					break;
				case "\r": {
					const next = this.buffer[i + 1];
					if (!next && !this.atEnd) return this.setNext("block-scalar");
					if (next === "\n") break;
				}
				default: break loop;
			}
			if (!ch && !this.atEnd) return this.setNext("block-scalar");
			if (indent >= this.indentNext) {
				if (this.blockScalarIndent === -1) this.indentNext = indent;
				else this.indentNext = this.blockScalarIndent + (this.indentNext === 0 ? 1 : this.indentNext);
				do {
					const cs = this.continueScalar(nl + 1);
					if (cs === -1) break;
					nl = this.buffer.indexOf("\n", cs);
				} while (nl !== -1);
				if (nl === -1) {
					if (!this.atEnd) return this.setNext("block-scalar");
					nl = this.buffer.length;
				}
			}
			let i = nl + 1;
			ch = this.buffer[i];
			while (ch === " ") ch = this.buffer[++i];
			if (ch === "	") {
				while (ch === "	" || ch === " " || ch === "\r" || ch === "\n") ch = this.buffer[++i];
				nl = i - 1;
			} else if (!this.blockScalarKeep) do {
				let i = nl - 1;
				let ch = this.buffer[i];
				if (ch === "\r") ch = this.buffer[--i];
				const lastChar = i;
				while (ch === " ") ch = this.buffer[--i];
				if (ch === "\n" && i >= this.pos && i + 1 + indent > lastChar) nl = i;
				else break;
			} while (true);
			yield "";
			yield* this.pushToIndex(nl + 1, true);
			return yield* this.parseLineStart();
		}
		*parsePlainScalar() {
			const inFlow = this.flowLevel > 0;
			let end = this.pos - 1;
			let i = this.pos - 1;
			let ch;
			while (ch = this.buffer[++i]) if (ch === ":") {
				const next = this.buffer[i + 1];
				if (isEmpty(next) || inFlow && flowIndicatorChars.has(next)) break;
				end = i;
			} else if (isEmpty(ch)) {
				let next = this.buffer[i + 1];
				if (ch === "\r") {
					if (next === "\n") {
						i += 1;
						ch = "\n";
						next = this.buffer[i + 1];
					} else end = i;
				}
				if (next === "#" || inFlow && flowIndicatorChars.has(next)) break;
				if (ch === "\n") {
					const cs = this.continueScalar(i + 1);
					if (cs === -1) break;
					i = Math.max(i, cs - 2);
				}
			} else {
				if (inFlow && flowIndicatorChars.has(ch)) break;
				end = i;
			}
			if (!ch && !this.atEnd) return this.setNext("plain-scalar");
			yield "";
			yield* this.pushToIndex(end + 1, true);
			return inFlow ? "flow" : "doc";
		}
		*pushCount(n) {
			if (n > 0) {
				yield this.buffer.substr(this.pos, n);
				this.pos += n;
				return n;
			}
			return 0;
		}
		*pushToIndex(i, allowEmpty) {
			const s = this.buffer.slice(this.pos, i);
			if (s) {
				yield s;
				this.pos += s.length;
				return s.length;
			} else if (allowEmpty) yield "";
			return 0;
		}
		*pushIndicators() {
			let n = 0;
			loop: while (true) {
				switch (this.charAt(0)) {
					case "!":
						n += yield* this.pushTag();
						n += yield* this.pushSpaces(true);
						continue loop;
					case "&":
						n += yield* this.pushUntil(isNotAnchorChar);
						n += yield* this.pushSpaces(true);
						continue loop;
					case "-":
					case "?":
					case ":": {
						const inFlow = this.flowLevel > 0;
						const ch1 = this.charAt(1);
						if (isEmpty(ch1) || inFlow && flowIndicatorChars.has(ch1)) {
							if (!inFlow) this.indentNext = this.indentValue + 1;
							else if (this.flowKey) this.flowKey = false;
							n += yield* this.pushCount(1);
							n += yield* this.pushSpaces(true);
							continue loop;
						}
					}
				}
				break loop;
			}
			return n;
		}
		*pushTag() {
			if (this.charAt(1) === "<") {
				let i = this.pos + 2;
				let ch = this.buffer[i];
				while (!isEmpty(ch) && ch !== ">") ch = this.buffer[++i];
				return yield* this.pushToIndex(ch === ">" ? i + 1 : i, false);
			} else {
				let i = this.pos + 1;
				let ch = this.buffer[i];
				while (ch) if (tagChars.has(ch)) ch = this.buffer[++i];
				else if (ch === "%" && hexDigits.has(this.buffer[i + 1]) && hexDigits.has(this.buffer[i + 2])) ch = this.buffer[i += 3];
				else break;
				return yield* this.pushToIndex(i, false);
			}
		}
		*pushNewline() {
			const ch = this.buffer[this.pos];
			if (ch === "\n") return yield* this.pushCount(1);
			else if (ch === "\r" && this.charAt(1) === "\n") return yield* this.pushCount(2);
			else return 0;
		}
		*pushSpaces(allowTabs) {
			let i = this.pos - 1;
			let ch;
			do
				ch = this.buffer[++i];
			while (ch === " " || allowTabs && ch === "	");
			const n = i - this.pos;
			if (n > 0) {
				yield this.buffer.substr(this.pos, n);
				this.pos = i;
			}
			return n;
		}
		*pushUntil(test) {
			let i = this.pos;
			let ch = this.buffer[i];
			while (!test(ch)) ch = this.buffer[++i];
			return yield* this.pushToIndex(i, false);
		}
	};
	//#endregion
	//#region node_modules/yaml/browser/dist/parse/line-counter.js
	/**
	* Tracks newlines during parsing in order to provide an efficient API for
	* determining the one-indexed `{ line, col }` position for any offset
	* within the input.
	*/
	var LineCounter = class {
		constructor() {
			this.lineStarts = [];
			/**
			* Should be called in ascending order. Otherwise, call
			* `lineCounter.lineStarts.sort()` before calling `linePos()`.
			*/
			this.addNewLine = (offset) => this.lineStarts.push(offset);
			/**
			* Performs a binary search and returns the 1-indexed { line, col }
			* position of `offset`. If `line === 0`, `addNewLine` has never been
			* called or `offset` is before the first known newline.
			*/
			this.linePos = (offset) => {
				let low = 0;
				let high = this.lineStarts.length;
				while (low < high) {
					const mid = low + high >> 1;
					if (this.lineStarts[mid] < offset) low = mid + 1;
					else high = mid;
				}
				if (this.lineStarts[low] === offset) return {
					line: low + 1,
					col: 1
				};
				if (low === 0) return {
					line: 0,
					col: offset
				};
				const start = this.lineStarts[low - 1];
				return {
					line: low,
					col: offset - start + 1
				};
			};
		}
	};
	//#endregion
	//#region node_modules/yaml/browser/dist/parse/parser.js
	function includesToken(list, type) {
		for (let i = 0; i < list.length; ++i) if (list[i].type === type) return true;
		return false;
	}
	function findNonEmptyIndex(list) {
		for (let i = 0; i < list.length; ++i) switch (list[i].type) {
			case "space":
			case "comment":
			case "newline": break;
			default: return i;
		}
		return -1;
	}
	function isFlowToken(token) {
		switch (token?.type) {
			case "alias":
			case "scalar":
			case "single-quoted-scalar":
			case "double-quoted-scalar":
			case "flow-collection": return true;
			default: return false;
		}
	}
	function getPrevProps(parent) {
		switch (parent.type) {
			case "document": return parent.start;
			case "block-map": {
				const it = parent.items[parent.items.length - 1];
				return it.sep ?? it.start;
			}
			case "block-seq": return parent.items[parent.items.length - 1].start;
			/* istanbul ignore next should not happen */
			default: return [];
		}
	}
	/** Note: May modify input array */
	function getFirstKeyStartProps(prev) {
		if (prev.length === 0) return [];
		let i = prev.length;
		loop: while (--i >= 0) switch (prev[i].type) {
			case "doc-start":
			case "explicit-key-ind":
			case "map-value-ind":
			case "seq-item-ind":
			case "newline": break loop;
		}
		while (prev[++i]?.type === "space");
		return prev.splice(i, prev.length);
	}
	function arrayPushArray(target, source) {
		if (source.length < 1e5) Array.prototype.push.apply(target, source);
		else for (let i = 0; i < source.length; ++i) target.push(source[i]);
	}
	function fixFlowSeqItems(fc) {
		if (fc.start.type === "flow-seq-start") {
			for (const it of fc.items) if (it.sep && !it.value && !includesToken(it.start, "explicit-key-ind") && !includesToken(it.sep, "map-value-ind")) {
				if (it.key) it.value = it.key;
				delete it.key;
				if (isFlowToken(it.value)) {
					if (it.value.end) arrayPushArray(it.value.end, it.sep);
					else it.value.end = it.sep;
				} else arrayPushArray(it.start, it.sep);
				delete it.sep;
			}
		}
	}
	/**
	* A YAML concrete syntax tree (CST) parser
	*
	* ```ts
	* const src: string = ...
	* for (const token of new Parser().parse(src)) {
	*   // token: Token
	* }
	* ```
	*
	* To use the parser with a user-provided lexer:
	*
	* ```ts
	* function* parse(source: string, lexer: Lexer) {
	*   const parser = new Parser()
	*   for (const lexeme of lexer.lex(source))
	*     yield* parser.next(lexeme)
	*   yield* parser.end()
	* }
	*
	* const src: string = ...
	* const lexer = new Lexer()
	* for (const token of parse(src, lexer)) {
	*   // token: Token
	* }
	* ```
	*/
	var Parser = class {
		/**
		* @param onNewLine - If defined, called separately with the start position of
		*   each new line (in `parse()`, including the start of input).
		*/
		constructor(onNewLine) {
			/** If true, space and sequence indicators count as indentation */
			this.atNewLine = true;
			/** If true, next token is a scalar value */
			this.atScalar = false;
			/** Current indentation level */
			this.indent = 0;
			/** Current offset since the start of parsing */
			this.offset = 0;
			/** On the same line with a block map key */
			this.onKeyLine = false;
			/** Top indicates the node that's currently being built */
			this.stack = [];
			/** The source of the current token, set in parse() */
			this.source = "";
			/** The type of the current token, set in parse() */
			this.type = "";
			this.lexer = new Lexer();
			this.onNewLine = onNewLine;
		}
		/**
		* Parse `source` as a YAML stream.
		* If `incomplete`, a part of the last line may be left as a buffer for the next call.
		*
		* Errors are not thrown, but yielded as `{ type: 'error', message }` tokens.
		*
		* @returns A generator of tokens representing each directive, document, and other structure.
		*/
		*parse(source, incomplete = false) {
			if (this.onNewLine && this.offset === 0) this.onNewLine(0);
			for (const lexeme of this.lexer.lex(source, incomplete)) yield* this.next(lexeme);
			if (!incomplete) yield* this.end();
		}
		/**
		* Advance the parser by the `source` of one lexical token.
		*/
		*next(source) {
			this.source = source;
			if (this.atScalar) {
				this.atScalar = false;
				yield* this.step();
				this.offset += source.length;
				return;
			}
			const type = tokenType(source);
			if (!type) {
				const message = `Not a YAML token: ${source}`;
				yield* this.pop({
					type: "error",
					offset: this.offset,
					message,
					source
				});
				this.offset += source.length;
			} else if (type === "scalar") {
				this.atNewLine = false;
				this.atScalar = true;
				this.type = "scalar";
			} else {
				this.type = type;
				yield* this.step();
				switch (type) {
					case "newline":
						this.atNewLine = true;
						this.indent = 0;
						if (this.onNewLine) this.onNewLine(this.offset + source.length);
						break;
					case "space":
						if (this.atNewLine && source[0] === " ") this.indent += source.length;
						break;
					case "explicit-key-ind":
					case "map-value-ind":
					case "seq-item-ind":
						if (this.atNewLine) this.indent += source.length;
						break;
					case "doc-mode":
					case "flow-error-end": return;
					default: this.atNewLine = false;
				}
				this.offset += source.length;
			}
		}
		/** Call at end of input to push out any remaining constructions */
		*end() {
			while (this.stack.length > 0) yield* this.pop();
		}
		get sourceToken() {
			return {
				type: this.type,
				offset: this.offset,
				indent: this.indent,
				source: this.source
			};
		}
		*step() {
			const top = this.peek(1);
			if (this.type === "doc-end" && top?.type !== "doc-end") {
				while (this.stack.length > 0) yield* this.pop();
				this.stack.push({
					type: "doc-end",
					offset: this.offset,
					source: this.source
				});
				return;
			}
			if (!top) return yield* this.stream();
			switch (top.type) {
				case "document": return yield* this.document(top);
				case "alias":
				case "scalar":
				case "single-quoted-scalar":
				case "double-quoted-scalar": return yield* this.scalar(top);
				case "block-scalar": return yield* this.blockScalar(top);
				case "block-map": return yield* this.blockMap(top);
				case "block-seq": return yield* this.blockSequence(top);
				case "flow-collection": return yield* this.flowCollection(top);
				case "doc-end": return yield* this.documentEnd(top);
			}
			/* istanbul ignore next should not happen */
			yield* this.pop();
		}
		peek(n) {
			return this.stack[this.stack.length - n];
		}
		*pop(error) {
			const token = error ?? this.stack.pop();
			/* istanbul ignore if should not happen */
			if (!token) yield {
				type: "error",
				offset: this.offset,
				source: "",
				message: "Tried to pop an empty stack"
			};
			else if (this.stack.length === 0) yield token;
			else {
				const top = this.peek(1);
				if (token.type === "block-scalar") token.indent = "indent" in top ? top.indent : 0;
				else if (token.type === "flow-collection" && top.type === "document") token.indent = 0;
				if (token.type === "flow-collection") fixFlowSeqItems(token);
				switch (top.type) {
					case "document":
						top.value = token;
						break;
					case "block-scalar":
						top.props.push(token);
						break;
					case "block-map": {
						const it = top.items[top.items.length - 1];
						if (it.value) {
							top.items.push({
								start: [],
								key: token,
								sep: []
							});
							this.onKeyLine = true;
							return;
						} else if (it.sep) it.value = token;
						else {
							Object.assign(it, {
								key: token,
								sep: []
							});
							this.onKeyLine = !it.explicitKey;
							return;
						}
						break;
					}
					case "block-seq": {
						const it = top.items[top.items.length - 1];
						if (it.value) top.items.push({
							start: [],
							value: token
						});
						else it.value = token;
						break;
					}
					case "flow-collection": {
						const it = top.items[top.items.length - 1];
						if (!it || it.value) top.items.push({
							start: [],
							key: token,
							sep: []
						});
						else if (it.sep) it.value = token;
						else Object.assign(it, {
							key: token,
							sep: []
						});
						return;
					}
					/* istanbul ignore next should not happen */
					default:
						yield* this.pop();
						yield* this.pop(token);
				}
				if ((top.type === "document" || top.type === "block-map" || top.type === "block-seq") && (token.type === "block-map" || token.type === "block-seq")) {
					const last = token.items[token.items.length - 1];
					if (last && !last.sep && !last.value && last.start.length > 0 && findNonEmptyIndex(last.start) === -1 && (token.indent === 0 || last.start.every((st) => st.type !== "comment" || st.indent < token.indent))) {
						if (top.type === "document") top.end = last.start;
						else top.items.push({ start: last.start });
						token.items.splice(-1, 1);
					}
				}
			}
		}
		*stream() {
			switch (this.type) {
				case "directive-line":
					yield {
						type: "directive",
						offset: this.offset,
						source: this.source
					};
					return;
				case "byte-order-mark":
				case "space":
				case "comment":
				case "newline":
					yield this.sourceToken;
					return;
				case "doc-mode":
				case "doc-start": {
					const doc = {
						type: "document",
						offset: this.offset,
						start: []
					};
					if (this.type === "doc-start") doc.start.push(this.sourceToken);
					this.stack.push(doc);
					return;
				}
			}
			yield {
				type: "error",
				offset: this.offset,
				message: `Unexpected ${this.type} token in YAML stream`,
				source: this.source
			};
		}
		*document(doc) {
			if (doc.value) return yield* this.lineEnd(doc);
			switch (this.type) {
				case "doc-start":
					if (findNonEmptyIndex(doc.start) !== -1) {
						yield* this.pop();
						yield* this.step();
					} else doc.start.push(this.sourceToken);
					return;
				case "anchor":
				case "tag":
				case "space":
				case "comment":
				case "newline":
					doc.start.push(this.sourceToken);
					return;
			}
			const bv = this.startBlockValue(doc);
			if (bv) this.stack.push(bv);
			else yield {
				type: "error",
				offset: this.offset,
				message: `Unexpected ${this.type} token in YAML document`,
				source: this.source
			};
		}
		*scalar(scalar) {
			if (this.type === "map-value-ind") {
				const start = getFirstKeyStartProps(getPrevProps(this.peek(2)));
				let sep;
				if (scalar.end) {
					sep = scalar.end;
					sep.push(this.sourceToken);
					delete scalar.end;
				} else sep = [this.sourceToken];
				const map = {
					type: "block-map",
					offset: scalar.offset,
					indent: scalar.indent,
					items: [{
						start,
						key: scalar,
						sep
					}]
				};
				this.onKeyLine = true;
				this.stack[this.stack.length - 1] = map;
			} else yield* this.lineEnd(scalar);
		}
		*blockScalar(scalar) {
			switch (this.type) {
				case "space":
				case "comment":
				case "newline":
					scalar.props.push(this.sourceToken);
					return;
				case "scalar":
					scalar.source = this.source;
					this.atNewLine = true;
					this.indent = 0;
					if (this.onNewLine) {
						let nl = this.source.indexOf("\n") + 1;
						while (nl !== 0) {
							this.onNewLine(this.offset + nl);
							nl = this.source.indexOf("\n", nl) + 1;
						}
					}
					yield* this.pop();
					break;
				/* istanbul ignore next should not happen */
				default:
					yield* this.pop();
					yield* this.step();
			}
		}
		*blockMap(map) {
			const it = map.items[map.items.length - 1];
			switch (this.type) {
				case "newline":
					this.onKeyLine = false;
					if (it.value) {
						const end = "end" in it.value ? it.value.end : void 0;
						if ((Array.isArray(end) ? end[end.length - 1] : void 0)?.type === "comment") end?.push(this.sourceToken);
						else map.items.push({ start: [this.sourceToken] });
					} else if (it.sep) it.sep.push(this.sourceToken);
					else it.start.push(this.sourceToken);
					return;
				case "space":
				case "comment":
					if (it.value) map.items.push({ start: [this.sourceToken] });
					else if (it.sep) it.sep.push(this.sourceToken);
					else {
						if (this.atIndentedComment(it.start, map.indent)) {
							const end = map.items[map.items.length - 2]?.value?.end;
							if (Array.isArray(end)) {
								arrayPushArray(end, it.start);
								end.push(this.sourceToken);
								map.items.pop();
								return;
							}
						}
						it.start.push(this.sourceToken);
					}
					return;
			}
			if (this.indent >= map.indent) {
				const atMapIndent = !this.onKeyLine && this.indent === map.indent;
				const atNextItem = atMapIndent && (it.sep || it.explicitKey) && this.type !== "seq-item-ind";
				let start = [];
				if (atNextItem && it.sep && !it.value) {
					const nl = [];
					for (let i = 0; i < it.sep.length; ++i) {
						const st = it.sep[i];
						switch (st.type) {
							case "newline":
								nl.push(i);
								break;
							case "space": break;
							case "comment":
								if (st.indent > map.indent) nl.length = 0;
								break;
							default: nl.length = 0;
						}
					}
					if (nl.length >= 2) start = it.sep.splice(nl[1]);
				}
				switch (this.type) {
					case "anchor":
					case "tag":
						if (atNextItem || it.value) {
							start.push(this.sourceToken);
							map.items.push({ start });
							this.onKeyLine = true;
						} else if (it.sep) it.sep.push(this.sourceToken);
						else it.start.push(this.sourceToken);
						return;
					case "explicit-key-ind":
						if (!it.sep && !it.explicitKey) {
							it.start.push(this.sourceToken);
							it.explicitKey = true;
						} else if (atNextItem || it.value) {
							start.push(this.sourceToken);
							map.items.push({
								start,
								explicitKey: true
							});
						} else this.stack.push({
							type: "block-map",
							offset: this.offset,
							indent: this.indent,
							items: [{
								start: [this.sourceToken],
								explicitKey: true
							}]
						});
						this.onKeyLine = true;
						return;
					case "map-value-ind":
						if (it.explicitKey) {
							if (!it.sep) {
								if (includesToken(it.start, "newline")) Object.assign(it, {
									key: null,
									sep: [this.sourceToken]
								});
								else {
									const start = getFirstKeyStartProps(it.start);
									this.stack.push({
										type: "block-map",
										offset: this.offset,
										indent: this.indent,
										items: [{
											start,
											key: null,
											sep: [this.sourceToken]
										}]
									});
								}
							} else if (it.value) map.items.push({
								start: [],
								key: null,
								sep: [this.sourceToken]
							});
							else if (includesToken(it.sep, "map-value-ind")) this.stack.push({
								type: "block-map",
								offset: this.offset,
								indent: this.indent,
								items: [{
									start,
									key: null,
									sep: [this.sourceToken]
								}]
							});
							else if (isFlowToken(it.key) && !includesToken(it.sep, "newline")) {
								const start = getFirstKeyStartProps(it.start);
								const key = it.key;
								const sep = it.sep;
								sep.push(this.sourceToken);
								delete it.key;
								delete it.sep;
								this.stack.push({
									type: "block-map",
									offset: this.offset,
									indent: this.indent,
									items: [{
										start,
										key,
										sep
									}]
								});
							} else if (start.length > 0) it.sep = it.sep.concat(start, this.sourceToken);
							else it.sep.push(this.sourceToken);
						} else if (!it.sep) Object.assign(it, {
							key: null,
							sep: [this.sourceToken]
						});
						else if (it.value || atNextItem) map.items.push({
							start,
							key: null,
							sep: [this.sourceToken]
						});
						else if (includesToken(it.sep, "map-value-ind")) this.stack.push({
							type: "block-map",
							offset: this.offset,
							indent: this.indent,
							items: [{
								start: [],
								key: null,
								sep: [this.sourceToken]
							}]
						});
						else it.sep.push(this.sourceToken);
						this.onKeyLine = true;
						return;
					case "alias":
					case "scalar":
					case "single-quoted-scalar":
					case "double-quoted-scalar": {
						const fs = this.flowScalar(this.type);
						if (atNextItem || it.value) {
							map.items.push({
								start,
								key: fs,
								sep: []
							});
							this.onKeyLine = true;
						} else if (it.sep) this.stack.push(fs);
						else {
							Object.assign(it, {
								key: fs,
								sep: []
							});
							this.onKeyLine = true;
						}
						return;
					}
					default: {
						const bv = this.startBlockValue(map);
						if (bv) {
							if (bv.type === "block-seq") {
								if (!it.explicitKey && it.sep && !includesToken(it.sep, "newline")) {
									yield* this.pop({
										type: "error",
										offset: this.offset,
										message: "Unexpected block-seq-ind on same line with key",
										source: this.source
									});
									return;
								}
							} else if (atMapIndent) map.items.push({ start });
							this.stack.push(bv);
							return;
						}
					}
				}
			}
			yield* this.pop();
			yield* this.step();
		}
		*blockSequence(seq) {
			const it = seq.items[seq.items.length - 1];
			switch (this.type) {
				case "newline":
					if (it.value) {
						const end = "end" in it.value ? it.value.end : void 0;
						if ((Array.isArray(end) ? end[end.length - 1] : void 0)?.type === "comment") end?.push(this.sourceToken);
						else seq.items.push({ start: [this.sourceToken] });
					} else it.start.push(this.sourceToken);
					return;
				case "space":
				case "comment":
					if (it.value) seq.items.push({ start: [this.sourceToken] });
					else {
						if (this.atIndentedComment(it.start, seq.indent)) {
							const end = seq.items[seq.items.length - 2]?.value?.end;
							if (Array.isArray(end)) {
								arrayPushArray(end, it.start);
								end.push(this.sourceToken);
								seq.items.pop();
								return;
							}
						}
						it.start.push(this.sourceToken);
					}
					return;
				case "anchor":
				case "tag":
					if (it.value || this.indent <= seq.indent) break;
					it.start.push(this.sourceToken);
					return;
				case "seq-item-ind":
					if (this.indent !== seq.indent) break;
					if (it.value || includesToken(it.start, "seq-item-ind")) seq.items.push({ start: [this.sourceToken] });
					else it.start.push(this.sourceToken);
					return;
			}
			if (this.indent > seq.indent) {
				const bv = this.startBlockValue(seq);
				if (bv) {
					this.stack.push(bv);
					return;
				}
			}
			yield* this.pop();
			yield* this.step();
		}
		*flowCollection(fc) {
			const it = fc.items[fc.items.length - 1];
			if (this.type === "flow-error-end") {
				let top;
				do {
					yield* this.pop();
					top = this.peek(1);
				} while (top?.type === "flow-collection");
			} else if (fc.end.length === 0) {
				switch (this.type) {
					case "comma":
					case "explicit-key-ind":
						if (!it || it.sep) fc.items.push({ start: [this.sourceToken] });
						else it.start.push(this.sourceToken);
						return;
					case "map-value-ind":
						if (!it || it.value) fc.items.push({
							start: [],
							key: null,
							sep: [this.sourceToken]
						});
						else if (it.sep) it.sep.push(this.sourceToken);
						else Object.assign(it, {
							key: null,
							sep: [this.sourceToken]
						});
						return;
					case "space":
					case "comment":
					case "newline":
					case "anchor":
					case "tag":
						if (!it || it.value) fc.items.push({ start: [this.sourceToken] });
						else if (it.sep) it.sep.push(this.sourceToken);
						else it.start.push(this.sourceToken);
						return;
					case "alias":
					case "scalar":
					case "single-quoted-scalar":
					case "double-quoted-scalar": {
						const fs = this.flowScalar(this.type);
						if (!it || it.value) fc.items.push({
							start: [],
							key: fs,
							sep: []
						});
						else if (it.sep) this.stack.push(fs);
						else Object.assign(it, {
							key: fs,
							sep: []
						});
						return;
					}
					case "flow-map-end":
					case "flow-seq-end":
						fc.end.push(this.sourceToken);
						return;
				}
				const bv = this.startBlockValue(fc);
				/* istanbul ignore else should not happen */
				if (bv) this.stack.push(bv);
				else {
					yield* this.pop();
					yield* this.step();
				}
			} else {
				const parent = this.peek(2);
				if (parent.type === "block-map" && (this.type === "map-value-ind" && parent.indent === fc.indent || this.type === "newline" && !parent.items[parent.items.length - 1].sep)) {
					yield* this.pop();
					yield* this.step();
				} else if (this.type === "map-value-ind" && parent.type !== "flow-collection") {
					const start = getFirstKeyStartProps(getPrevProps(parent));
					fixFlowSeqItems(fc);
					const sep = fc.end.splice(1, fc.end.length);
					sep.push(this.sourceToken);
					const map = {
						type: "block-map",
						offset: fc.offset,
						indent: fc.indent,
						items: [{
							start,
							key: fc,
							sep
						}]
					};
					this.onKeyLine = true;
					this.stack[this.stack.length - 1] = map;
				} else yield* this.lineEnd(fc);
			}
		}
		flowScalar(type) {
			if (this.onNewLine) {
				let nl = this.source.indexOf("\n") + 1;
				while (nl !== 0) {
					this.onNewLine(this.offset + nl);
					nl = this.source.indexOf("\n", nl) + 1;
				}
			}
			return {
				type,
				offset: this.offset,
				indent: this.indent,
				source: this.source
			};
		}
		startBlockValue(parent) {
			switch (this.type) {
				case "alias":
				case "scalar":
				case "single-quoted-scalar":
				case "double-quoted-scalar": return this.flowScalar(this.type);
				case "block-scalar-header": return {
					type: "block-scalar",
					offset: this.offset,
					indent: this.indent,
					props: [this.sourceToken],
					source: ""
				};
				case "flow-map-start":
				case "flow-seq-start": return {
					type: "flow-collection",
					offset: this.offset,
					indent: this.indent,
					start: this.sourceToken,
					items: [],
					end: []
				};
				case "seq-item-ind": return {
					type: "block-seq",
					offset: this.offset,
					indent: this.indent,
					items: [{ start: [this.sourceToken] }]
				};
				case "explicit-key-ind": {
					this.onKeyLine = true;
					const start = getFirstKeyStartProps(getPrevProps(parent));
					start.push(this.sourceToken);
					return {
						type: "block-map",
						offset: this.offset,
						indent: this.indent,
						items: [{
							start,
							explicitKey: true
						}]
					};
				}
				case "map-value-ind": {
					this.onKeyLine = true;
					const start = getFirstKeyStartProps(getPrevProps(parent));
					return {
						type: "block-map",
						offset: this.offset,
						indent: this.indent,
						items: [{
							start,
							key: null,
							sep: [this.sourceToken]
						}]
					};
				}
			}
			return null;
		}
		atIndentedComment(start, indent) {
			if (this.type !== "comment") return false;
			if (this.indent <= indent) return false;
			return start.every((st) => st.type === "newline" || st.type === "space");
		}
		*documentEnd(docEnd) {
			if (this.type !== "doc-mode") {
				if (docEnd.end) docEnd.end.push(this.sourceToken);
				else docEnd.end = [this.sourceToken];
				if (this.type === "newline") yield* this.pop();
			}
		}
		*lineEnd(token) {
			switch (this.type) {
				case "comma":
				case "doc-start":
				case "doc-end":
				case "flow-seq-end":
				case "flow-map-end":
				case "map-value-ind":
					yield* this.pop();
					yield* this.step();
					break;
				case "newline": this.onKeyLine = false;
				default:
					if (token.end) token.end.push(this.sourceToken);
					else token.end = [this.sourceToken];
					if (this.type === "newline") yield* this.pop();
			}
		}
	};
	//#endregion
	//#region node_modules/yaml/browser/dist/public-api.js
	function parseOptions(options) {
		const prettyErrors = options.prettyErrors !== false;
		return {
			lineCounter: options.lineCounter || prettyErrors && new LineCounter() || null,
			prettyErrors
		};
	}
	/** Parse an input string into a single YAML.Document */
	function parseDocument(source, options = {}) {
		const { lineCounter, prettyErrors } = parseOptions(options);
		const parser = new Parser(lineCounter?.addNewLine);
		const composer = new Composer(options);
		let doc = null;
		for (const _doc of composer.compose(parser.parse(source), true, source.length)) if (!doc) doc = _doc;
		else if (doc.options.logLevel !== "silent") {
			doc.errors.push(new YAMLParseError(_doc.range.slice(0, 2), "MULTIPLE_DOCS", "Source contains multiple documents; please use YAML.parseAllDocuments()"));
			break;
		}
		if (prettyErrors && lineCounter) {
			doc.errors.forEach(prettifyError(source, lineCounter));
			doc.warnings.forEach(prettifyError(source, lineCounter));
		}
		return doc;
	}
	/** O BOM do começo do texto, se houver; senão, vazio. */
	const bomDe = (texto) => texto.startsWith("﻿") ? "﻿" : "";
	/** O texto sem o BOM do começo. */
	const semBom = (texto) => texto.slice(bomDe(texto).length);
	/** O texto como um `<textarea>` o mostra e devolve: sem BOM e com `\n` em todo final de linha. */
	const paraOEditor = (conteudo) => semBom(conteudo).replace(/\r\n?/g, "\n");
	/** O final de linha mais usado no texto (`\r\n`, `\r` ou `\n`); sem nenhum, `\n`. */
	function finalDeLinhaMaisUsado(texto) {
		const contagem = /* @__PURE__ */ new Map([["\n", 0]]);
		for (const [final] of texto.matchAll(/\r\n|\r|\n/g)) contagem.set(final, (contagem.get(final) ?? 0) + 1);
		return [...contagem].reduce((mais, final) => final[1] > mais[1] ? final : mais)[0];
	}
	/** `\r\n` se o texto tem algum; senão, `\n`. */
	const crlfSeHouver = (texto) => texto.includes("\r\n") ? "\r\n" : "\n";
	//#endregion
	//#region src/comum/frontmatter.ts
	const ABERTURA = /^---[ \t]*\r?\n/;
	const FECHAMENTO = /^---[ \t]*\r?$/m;
	/** Separa o YAML do frontmatter do corpo. Sem a linha `---` de fechamento, não há frontmatter. */
	function separar(conteudo) {
		const abertura = ABERTURA.exec(conteudo);
		if (!abertura) return {
			yaml: null,
			corpo: conteudo
		};
		const resto = conteudo.slice(abertura[0].length);
		const fechamento = FECHAMENTO.exec(resto);
		if (!fechamento) return {
			yaml: null,
			corpo: conteudo
		};
		const corpo = resto.slice(fechamento.index + fechamento[0].length).replace(/^\n/, "");
		return {
			yaml: resto.slice(0, fechamento.index),
			corpo
		};
	}
	function lerMetadados(conteudo) {
		const { yaml, corpo } = separar(semBom(conteudo));
		const sem = (problema) => ({
			propriedades: {},
			problema,
			corpo
		});
		if (yaml === null) return sem("sem-metadados");
		const documento = parseDocument(yaml, { prettyErrors: false });
		if (documento.errors.length > 0) return sem("yaml-invalido");
		const valor = documento.toJS();
		if (valor === null || valor === void 0) return sem("sem-metadados");
		if (typeof valor !== "object" || Array.isArray(valor)) return sem("yaml-invalido");
		return {
			propriedades: valor,
			problema: null,
			corpo
		};
	}
	/** Nome comparável: sem acentos e sem diferença de maiúsculas (`Title` = `title`, `título` = `titulo`). */
	const comparavel = (nome) => nome.normalize("NFD").replace(/\p{M}/gu, "").trim().toLowerCase();
	const vazio = (valor) => valor === null || valor === void 0 || typeof valor === "string" && !valor.trim();
	/** O primeiro valor não vazio entre as variantes de uma propriedade, na ordem do arquivo. */
	function propriedade(propriedades, variantes) {
		for (const [nome, valor] of Object.entries(propriedades)) if (variantes.includes(comparavel(nome)) && !vazio(valor)) return valor;
	}
	/** A chave de onde `propriedade()` tira o valor; sem valor em nenhuma, a primeira variante presente. */
	function chaveDaPropriedade(propriedades, variantes) {
		const chaves = Object.keys(propriedades).filter((nome) => variantes.includes(comparavel(nome)));
		return chaves.find((nome) => !vazio(propriedades[nome])) ?? chaves[0];
	}
	/** Valor escalar como texto; listas, mapas e vazios dão `null`. */
	function textoSimples(valor) {
		if (typeof valor === "string") return valor.trim() || null;
		if (typeof valor === "number" || typeof valor === "boolean") return String(valor);
		return null;
	}
	//#endregion
	//#region src/comum/tabela-markdown.ts
	const DELIMITADORA = /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/;
	/** A linha delimitadora da tabela: traços, talvez com os dois-pontos do alinhamento, entre barras. */
	const ehDelimitadora = (linha) => linha !== void 0 && linha.includes("|") && DELIMITADORA.test(linha);
	/** As barras que separam as células: nem a escapada, nem a de dentro de um wikilink fechado na mesma linha. */
	function barrasDaLinha(linha) {
		const barras = [];
		for (let i = 0; i < linha.length; i++) {
			if (linha.startsWith("[[", i)) {
				const fecha = linha.indexOf("]]", i + 2);
				if (fecha >= 0) {
					i = fecha + 1;
					continue;
				}
			}
			if (linha[i] === "|" && linha[i - 1] !== "\\") barras.push(i);
		}
		return barras;
	}
	/** As células de uma linha de tabela: onde começa e termina o conteúdo de cada uma, sem os espaços das pontas. */
	function celulasDaLinha(linha) {
		const barras = barrasDaLinha(linha);
		const comeco = linha.length - linha.trimStart().length;
		const fim = linha.trimEnd().length;
		if (barras[0] !== comeco) barras.unshift(comeco - 1);
		if (barras.at(-1) !== fim - 1) barras.push(fim);
		const resultado = [];
		for (let i = 0; i + 1 < barras.length; i++) {
			const conteudo = linha.slice(barras[i] + 1, barras[i + 1]);
			const antes = conteudo.length - conteudo.trimStart().length;
			resultado.push([barras[i] + 1 + antes, barras[i] + 1 + conteudo.trimEnd().length]);
		}
		return resultado;
	}
	//#endregion
	//#region src/comum/tags.ts
	const TAG_NO_TEXTO = /(?<=^|\s)#([\p{L}\p{M}\p{N}_/-]+)/gu;
	const SO_NUMEROS = /^\p{N}+$/u;
	/** As tags do texto, na ordem, com as repetidas; quem lê decide o que fazer com o código (`semCodigo`). */
	function tagsNoTexto(texto) {
		if (!texto.includes("#")) return [];
		return [...texto.matchAll(TAG_NO_TEXTO)].flatMap((achado) => SO_NUMEROS.test(achado[1]) ? [] : [{
			nome: achado[1],
			inicio: achado.index,
			fim: achado.index + achado[0].length
		}]);
	}
	//#endregion
	//#region src/comum/credenciais.ts
	/**
	* Palavras que, abrindo um rótulo, dizem que o valor é uma credencial. Só no singular: no plural
	* ("Senhas: ver a política"), o rótulo costuma apresentar um assunto, não um valor. A chave do
	* frontmatter no plural (`senhas: [x, y]`) é outra coisa: ver `ehChaveDeCredencial`.
	*/
	const PALAVRAS_DE_CREDENCIAL = /* @__PURE__ */ new Set([
		"senha",
		"password",
		"passwd",
		"pwd",
		"passphrase",
		"secret",
		"token",
		"credencial",
		"apikey"
	]);
	/** Palavras curtas e ambíguas: só valem como rótulo inteiro ("PIN: 1234"). */
	const SOZINHAS = /* @__PURE__ */ new Set(["pin", "pass"]);
	/** Rótulos de mais de uma palavra. */
	const ROTULO_COMPOSTO = /^(chave (de |da |do )?(api|acesso)|chave (secreta|privada)|(api|private|secret|access) key|client secret)(\s|$)/;
	/** Palavras que podem vir antes da palavra de credencial: "Nova senha", "Wi-Fi password". */
	const QUALIFICADORES = /* @__PURE__ */ new Set([
		"a",
		"o",
		"sua",
		"seu",
		"minha",
		"meu",
		"nova",
		"novo",
		"antiga",
		"antigo",
		"atual",
		"the",
		"my",
		"your",
		"new",
		"old",
		"current",
		"default",
		"admin",
		"root",
		"master",
		"wifi",
		"wi-fi",
		"rede",
		"api",
		"access",
		"client",
		"auth",
		"app",
		"user",
		"db",
		"ssh",
		"ftp",
		"vpn",
		"smtp",
		"email",
		"e-mail"
	]);
	/** Partes de um nome composto que fazem dele uma credencial, em qualquer posição: db_password, senha_wifi, SENHA-WIFI. */
	const PARTES_DE_NOME = /* @__PURE__ */ new Set([
		"password",
		"passwd",
		"pwd",
		"senha",
		"secret",
		"token",
		"apikey"
	]);
	/** "pass" só no fim (db_pass): no começo, costuma ser outra coisa (pass-through). */
	const SO_NO_FIM = "pass";
	const ANTES_DE_KEY = /* @__PURE__ */ new Set([
		"api",
		"secret",
		"access",
		"private"
	]);
	/** No máximo tantas palavras num rótulo claro; até tantas, num rótulo dentro de uma frase. */
	const PALAVRAS_NO_ROTULO = 5;
	const PALAVRAS_NA_FRASE = 10;
	function nomeComposto(palavra) {
		const partes = palavra.split(/[_.-]+/).filter(Boolean);
		if (partes.length < 2) return false;
		return partes.at(-1) === SO_NO_FIM || partes.some((parte, i) => PARTES_DE_NOME.has(parte) || parte === "key" && i > 0 && ANTES_DE_KEY.has(partes[i - 1]));
	}
	/** "senha", "Usuário/Senha", "DB_PASSWORD". */
	const ehPalavraDeCredencial = (palavra) => palavra.split("/").some((parte) => PALAVRAS_DE_CREDENCIAL.has(parte) || nomeComposto(parte));
	/**
	* O rótulo, sem a marcação Markdown em volta: citação, lista, tarefa, link (fica o texto que ele
	* mostra: `[Senha](url)`, `[[Cofre|Senha]]`, `[[Senha do roteador]]`), ênfase, código, aspas.
	*/
	const semMarcacao = (rotulo) => rotulo.replace(/^\s*(>\s*)*/, "").replace(/^([-*+]|\d+[.)])\s+/, "").replace(/^\[[ xX]?\]\s+/, "").replace(/\]\([^)]*\)/g, "").replace(/\[\[[^\]|]*\|/g, "").replace(/[[\]]/g, "").replace(/[*`"'~]/g, "").replace(/^_+|_+$/g, "").trim();
	/**
	* Que rótulo é o texto antes de um separador:
	* - `claro`: até 5 palavras, começando pela palavra de credencial, talvez depois de um qualificador
	*   ("Senha", "Nova senha do roteador", "Chave de API") — qualquer valor depois dele é credencial;
	* - `em-frase`: até 10 palavras com a palavra de credencial em qualquer lugar ("a nova senha padrão
	*   é esta") — só vale quando o valor parece segredo;
	* - `null`: não é rótulo de credencial.
	*/
	function rotuloDe(texto) {
		const rotulo = comparavel(semMarcacao(texto));
		const palavras = rotulo.split(/\s+/).filter(Boolean);
		if (palavras.length === 0 || palavras.length > PALAVRAS_NA_FRASE) return null;
		if (palavras.length <= PALAVRAS_NO_ROTULO) {
			if (ROTULO_COMPOSTO.test(rotulo)) return "claro";
			if (palavras.length === 1 && SOZINHAS.has(palavras[0])) return "claro";
			if (ehPalavraDeCredencial(palavras[0])) return "claro";
			if (palavras.length >= 2 && QUALIFICADORES.has(palavras[0]) && ehPalavraDeCredencial(palavras[1])) return "claro";
		}
		return palavras.some(ehPalavraDeCredencial) ? "em-frase" : null;
	}
	/** O texto é um rótulo claro de credencial: "Senha", "Nova senha do roteador", "Chave de API", "senha_wifi". */
	const ehRotuloDeCredencial = (texto) => rotuloDe(texto) === "claro";
	/**
	* O valor parece segredo: a primeira palavra (sem contar o que está ~~riscado~~ nem a pontuação do
	* fim) tem 4 caracteres ou mais e algum número ou símbolo — "Ab!9xyz", "n0va@2026"; não "pedir",
	* nem "30". Link não é segredo: é onde a informação está.
	*/
	function pareceSegredo(valor) {
		const palavra = valor.replace(/~~[^~]*~~/g, " ").trim().split(/\s+/)[0].replace(/[.,;]+$/, "");
		if (/^(\[|<|[a-z][a-z0-9+.-]*:\/\/)/i.test(palavra)) return false;
		return palavra.length >= 4 && /[^\p{L}]/u.test(palavra);
	}
	const SEPARADOR = /\s*(?::(?!\/\/)|=|\s[-–—]\s)\s*/g;
	const FIM_DE_FRASE = /[.;,!?]\s/g;
	const ANTES_DO_VALOR = /^[\s*_]*/;
	/**
	* Onde começa o texto do link aberto e ainda não fechado antes de `ate`: depois do `[` de
	* `[Senha: x](url)`, ou do `|` de `[[Cofre|Senha: x]]`; -1 fora de link.
	*/
	function textoDoLinkAberto(pedaco, ate) {
		let abertos = 0;
		let inicio = -1;
		for (let i = 0; i < ate; i++) {
			const caractere = pedaco[i];
			if (caractere === "[") {
				abertos++;
				inicio = i + 1;
			} else if (caractere === "]" && abertos > 0) {
				abertos--;
				if (abertos === 0) inicio = -1;
			} else if (caractere === "|" && abertos > 0) inicio = i + 1;
		}
		return abertos > 0 ? inicio : -1;
	}
	/** O valor depois de um rótulo de credencial, num pedaço de linha (a linha ou uma célula). */
	function valorRotulado(texto, de, ate) {
		const pedaco = texto.slice(de, ate);
		let comeco = 0;
		for (const separador of pedaco.matchAll(SEPARADOR)) {
			let inicioDoRotulo = comeco;
			for (const fim of pedaco.slice(comeco, separador.index).matchAll(FIM_DE_FRASE)) inicioDoRotulo = comeco + fim.index + fim[0].length;
			const noLink = textoDoLinkAberto(pedaco, separador.index);
			inicioDoRotulo = Math.max(inicioDoRotulo, noLink);
			comeco = separador.index + separador[0].length;
			const rotulo = rotuloDe(pedaco.slice(inicioDoRotulo, separador.index));
			if (!rotulo) continue;
			const inicio = comeco + ANTES_DO_VALOR.exec(pedaco.slice(comeco))[0].length;
			const fechamento = noLink >= 0 ? pedaco.indexOf("]", inicio) : -1;
			const fim = fechamento >= 0 ? inicio + pedaco.slice(inicio, fechamento).trimEnd().length : pedaco.trimEnd().length;
			if (fim <= inicio || rotulo === "em-frase" && !pareceSegredo(pedaco.slice(inicio, fim))) continue;
			return [de + inicio, de + fim];
		}
		return null;
	}
	/**
	* Os valores rotulados num pedaço de linha. O valor vai até o fim do pedaço, a não ser dentro do
	* texto de um link: aí acaba com o link, e a procura segue depois dele (`[Senha: x](url) e [[Cofre|token = y]]`).
	*/
	function valoresRotulados(texto, de, ate) {
		const valores = [];
		for (let valor = valorRotulado(texto, de, ate); valor; valor = valorRotulado(texto, valor[1], ate)) valores.push(valor);
		return valores;
	}
	const ENTRE_PARENTESES = /\(\s*(senha|password|passwd|pwd)(?:\s*[:=]\s*|\s+)([^\s()]+)\s*\)/gi;
	const DESCRICOES = /* @__PURE__ */ new Set([
		"padrao",
		"antiga",
		"nova",
		"atual",
		"forte",
		"fraca",
		"temporaria",
		"provisoria",
		"errada",
		"expirada",
		"default",
		"reset",
		"old",
		"new"
	]);
	function valoresEntreParenteses(linha) {
		const valores = [];
		for (const achado of linha.matchAll(ENTRE_PARENTESES)) {
			const valor = achado[2];
			if (DESCRICOES.has(comparavel(valor))) continue;
			const inicio = achado.index + achado[0].lastIndexOf(valor);
			valores.push([inicio, inicio + valor.length]);
		}
		return valores;
	}
	/** Contas de administrador ou de fábrica: em "admin / x", com a barra entre espaços, o x é a senha. */
	const USUARIOS_CONHECIDOS = /* @__PURE__ */ new Set([
		"admin",
		"administrator",
		"administrador",
		"adm",
		"root",
		"sa",
		"sysadmin",
		"superuser",
		"supervisor",
		"guest",
		"ubnt",
		"postgres",
		"operator",
		"operador",
		"suporte",
		"support",
		"user",
		"usuario"
	]);
	/** Rótulos de usuário: depois deles, "usuário/senha" é um par, com ou sem espaços na barra. */
	const ROTULOS_DE_USUARIO = /* @__PURE__ */ new Set([
		"usuario",
		"user",
		"username",
		"login",
		"logon",
		"admin",
		"administrador",
		"administrator",
		"root"
	]);
	/**
	* Um par: o usuário (uma palavra que pode ter `.`, `_`, `-` e `@`), a barra e a senha (até o espaço).
	* O usuário começa no começo da linha ou depois de espaço, parêntese, colchete, aspas, ênfase ou `|`:
	* nunca depois de `/` ou de `:` — aí é um caminho ou um endereço (`/home/admin/x`, `https://…/admin/x`).
	*/
	const PAR = /(?<=^|[\s(["'*_`|>])([\p{L}\p{N}][\p{L}\p{N}._@-]*)([*_`]*)(\s*)\/(\s*)([*_`]*)([^\s/\\|]+)/gu;
	/** A pontuação que fecha a frase, o parêntese ou a ênfase não é da senha. */
	const DEPOIS_DA_SENHA = /[.,;:)\]}"'*_`]+$/;
	/** "config.php", "rel2026.xlsx": sem espaços na barra, um nome de arquivo é caminho, não senha. */
	const NOME_DE_ARQUIVO = /\.[a-z][a-z0-9]{0,4}$/i;
	/** O texto é um rótulo de usuário: "Usuário", "Login do roteador", "Admin". */
	function ehRotuloDeUsuario(texto) {
		const palavras = comparavel(semMarcacao(texto)).split(/\s+/).filter(Boolean);
		if (palavras.length === 0 || palavras.length > PALAVRAS_NO_ROTULO) return false;
		return ROTULOS_DE_USUARIO.has(palavras[0]) || QUALIFICADORES.has(palavras[0]) && ROTULOS_DE_USUARIO.has(palavras[1] ?? "");
	}
	/**
	* Antes do usuário vem um rótulo de usuário: logo antes, sem separador ("Usuário admin / x"), ou
	* antes de um separador logo antes dele ("Login: joao/x", "**Admin:** x/y", "Usuário do roteador = x/y").
	*/
	function rotuloDeUsuarioAntes(pedaco, inicioDoUsuario) {
		const antes = pedaco.slice(0, inicioDoUsuario);
		const palavra = /([\p{L}\p{M}]+)[*_`]*\s+$/u.exec(antes)?.[1];
		if (palavra && ROTULOS_DE_USUARIO.has(comparavel(palavra))) return true;
		const separador = /(?::|=|\s[-–—])[*_`]*\s*$/.exec(antes);
		if (!separador) return false;
		let inicioDoRotulo = 0;
		for (const fim of antes.slice(0, separador.index).matchAll(FIM_DE_FRASE)) inicioDoRotulo = fim.index + fim[0].length;
		return ehRotuloDeUsuario(antes.slice(inicioDoRotulo, separador.index));
	}
	/** "4521", "2019", "192.168.1.1", "2026-Q1": começa com número e tem no máximo uma letra. */
	const pareceNumero = (senha) => /^\p{N}/u.test(senha) && (senha.match(/\p{L}/gu)?.length ?? 0) <= 1;
	/** Um endereço (IP, com ou sem porta), uma versão ou um ano não são a senha de um par. */
	const ENDERECO_OU_ANO = /^(\d+(\.\d+)+(:\d+)?|(19|20)\d\d)$/;
	/**
	* A conta está sozinha, como numa lista de acessos: no começo do pedaço, depois de um separador ou
	* de um marcador de lista ("NVR: admin / 4321", "- root / 1234"), e não no meio de uma frase
	* ("Chamado do suporte / 4521", "Grupo de usuário / 2026-Q1").
	*/
	function contaSozinha(pedaco, inicioDoUsuario) {
		const antes = pedaco.slice(0, inicioDoUsuario).replace(/[\s*_`"']+$/, "");
		return antes === "" || /[:=([\]|>+–—-]$/.test(antes) || /^\s*\d+[.)]$/.test(antes);
	}
	/**
	* As senhas dos pares usuário/senha num pedaço de linha. É par quando a senha parece segredo (ou é
	* igual ao usuário: "admin / admin") e o usuário é uma conta conhecida, com a barra entre espaços
	* ("admin / x"), ou vem depois de um rótulo de usuário ("Usuário: joao/x"). Ficam de fora caminhos,
	* frações, datas, "TCP/IP", "e/ou" e pares de palavras ("admin / leitura"). Num vault de TI, o
	* número depois da barra costuma ser outra coisa (ticket 12 da Fase 3): o endereço e o ano nunca são
	* senha, e o outro número só é senha quando a conta está sozinha ("admin / 1234", e não "Chamado do
	* suporte / 4521").
	*/
	function valoresDePar(texto, de, ate) {
		const pedaco = texto.slice(de, ate);
		const valores = [];
		if (!pedaco.includes("/")) return valores;
		for (const achado of pedaco.matchAll(PAR)) {
			const [inteiro, usuario, fechaUsuario, espacoAntes, espacoDepois, abreSenha, bruta] = achado;
			if (pedaco[achado.index + inteiro.length] === "/") continue;
			const senha = bruta.replace(DEPOIS_DA_SENHA, "");
			if (!senha) continue;
			const espacada = espacoAntes.length > 0 && espacoDepois.length > 0;
			if (!espacada && NOME_DE_ARQUIVO.test(senha)) continue;
			const conhecido = USUARIOS_CONHECIDOS.has(comparavel(usuario));
			const depoisDoRotulo = rotuloDeUsuarioAntes(pedaco, achado.index);
			if (!(conhecido && espacada) && !depoisDoRotulo) continue;
			if (!pareceSegredo(senha) && comparavel(senha) !== comparavel(usuario)) continue;
			if (pareceNumero(senha) && (ENDERECO_OU_ANO.test(senha) || !(depoisDoRotulo || contaSozinha(pedaco, achado.index)))) continue;
			const inicio = de + achado.index + usuario.length + fechaUsuario.length + espacoAntes.length + 1 + espacoDepois.length + abreSenha.length;
			valores.push([inicio, inicio + senha.length]);
		}
		return valores;
	}
	/**
	* As credenciais de uma linha de tabela: as células da coluna de credencial; o resto da linha quando
	* a primeira célula é um rótulo de credencial; ou o valor rotulado dentro de cada célula.
	*/
	function credenciaisDaLinhaDeTabela(linha, colunas) {
		const deCadaCelula = celulasDaLinha(linha);
		const [primeira, ...outras] = deCadaCelula;
		const naoVazias = (celula) => celula[1] > celula[0];
		if (primeira && ehRotuloDeCredencial(linha.slice(...primeira))) return outras.filter(naoVazias);
		return deCadaCelula.flatMap((celula, coluna) => {
			if (colunas.has(coluna)) return naoVazias(celula) ? [celula] : [];
			return [...valoresRotulados(linha, ...celula), ...valoresDePar(linha, ...celula)];
		});
	}
	/** As colunas do cabeçalho de uma tabela cujo rótulo é de credencial ("Senha", "Senha/PIN"). */
	function colunasDeCredencial(cabecalho) {
		const colunas = /* @__PURE__ */ new Set();
		celulasDaLinha(cabecalho).forEach((celula, coluna) => {
			if (ehRotuloDeCredencial(cabecalho.slice(...celula))) colunas.add(coluna);
		});
		return colunas;
	}
	const ehDeTabela = (linha) => linha !== void 0 && linha.includes("|") && linha.trim() !== "";
	/**
	* O papel da linha numa tabela Markdown: fora de tabela, cabeçalho, delimitadora ou linha de dados
	* (com o cabeçalho). Procura para cima, até a delimitadora, só enquanto as linhas têm `|`.
	*/
	function naTabela(linhas, numero) {
		if (!ehDeTabela(linhas[numero])) return "fora";
		for (let acima = numero; acima >= 1 && ehDeTabela(linhas[acima]); acima--) {
			if (!ehDelimitadora(linhas[acima]) || !ehDeTabela(linhas[acima - 1])) continue;
			return acima === numero ? "delimitadora" : { cabecalho: linhas[acima - 1] };
		}
		return ehDelimitadora(linhas[numero + 1]) ? "cabecalho" : "fora";
	}
	/**
	* O valor sozinho numa linha, logo abaixo de uma linha que é só um rótulo claro de credencial
	* ("Senha do wi-fi" ou "Senha:" e, na linha de baixo, uma palavra só).
	*/
	function valorNaLinhaDeBaixo(linhas, numero) {
		const linha = linhas[numero];
		const valor = semMarcacao(linha);
		if (!valor || /\s/.test(valor)) return null;
		const rotulo = linhas[numero - 1]?.trim().replace(/:$/, "");
		if (!rotulo || !ehRotuloDeCredencial(rotulo)) return null;
		return [linha.length - linha.trimStart().length, linha.trimEnd().length];
	}
	/** Os valores de credenciais numa linha do texto (dada pelo número, a partir de 0), em ordem. */
	function credenciaisNaLinha(linhas, numero) {
		const linha = linhas[numero] ?? "";
		const papel = naTabela(linhas, numero);
		const achados = [];
		if (typeof papel === "object") achados.push(...credenciaisDaLinhaDeTabela(linha, colunasDeCredencial(papel.cabecalho)));
		else if (papel === "fora") {
			const rotulados = valoresRotulados(linha, 0, linha.length);
			const deBaixo = rotulados.length === 0 ? valorNaLinhaDeBaixo(linhas, numero) : null;
			achados.push(...rotulados, ...deBaixo ? [deBaixo] : [], ...valoresDePar(linha, 0, linha.length));
		}
		achados.push(...valoresEntreParenteses(linha));
		return foraDoQueNaoESegredo(linha, semSobrepor(achados));
	}
	const EMOJI_DAS_TAREFAS = /[📅⏳🛫✅➕❌]/u;
	const DATA_DAS_TAREFAS = /[ \t]*[📅⏳🛫✅➕❌]\uFE0F?[ \t]*\d{4}-\d{2}-\d{2}(?!\d)/gu;
	const WIKILINK$2 = /!?\[\[[^[\]\n]*\]\]/g;
	/** O pedaço que sobra de um corte só com pontuação (o ponto depois do link) não é segredo. */
	const SO_PONTUACAO = /^[.,;:!?()[\]{}"'`*_~\-–—]+$/;
	const ondeEsta = (linha, regra) => [...linha.matchAll(regra)].map((achado) => [achado.index, achado.index + achado[0].length]);
	/** O intervalo sem as pontas de espaço; `null` quando não sobra nada. */
	function aparado(linha, [a, b]) {
		while (a < b && /\s/.test(linha[a])) a++;
		while (b > a && /\s/.test(linha[b - 1])) b--;
		return b > a ? [a, b] : null;
	}
	/** Os intervalos sem o que não é segredo dentro deles, aparados; o que sobra de um corte vira pedaços. */
	function foraDoQueNaoESegredo(linha, intervalos) {
		if (intervalos.length === 0) return intervalos;
		const datas = EMOJI_DAS_TAREFAS.test(linha) ? ondeEsta(linha, DATA_DAS_TAREFAS) : [];
		const links = linha.includes("[[") ? ondeEsta(linha, WIKILINK$2) : [];
		const tags = tagsNoTexto(linha).map(({ inicio, fim }) => [inicio, fim]);
		if (datas.length === 0 && links.length === 0 && tags.length === 0) return intervalos;
		return intervalos.flatMap(([inicio, fim]) => {
			const depoisDaPrimeiraPalavra = inicio + /^\S*/.exec(linha.slice(inicio, fim))[0].length;
			const cortes = [
				...datas,
				...links.filter(([a]) => a >= inicio),
				...tags.filter(([a]) => a >= depoisDaPrimeiraPalavra)
			].filter(([a, b]) => a < fim && b > inicio).sort((x, y) => x[0] - y[0]);
			if (cortes.length === 0) return [[inicio, fim]];
			const pedacos = [];
			let de = inicio;
			for (const [a, b] of cortes) {
				if (a > de) pedacos.push([de, Math.min(a, fim)]);
				de = Math.max(de, b);
			}
			if (de < fim) pedacos.push([de, fim]);
			return pedacos.flatMap((pedaco) => {
				const sobra = aparado(linha, pedaco);
				return sobra && !SO_PONTUACAO.test(linha.slice(...sobra)) ? [sobra] : [];
			});
		});
	}
	/** O que a tela mostra no lugar do valor de uma credencial, fora da lâmina em modo de revelar. */
	const MASCARA = "••••••";
	/** A linha com cada intervalo (em ordem, sem sobrepor) trocado pela máscara. */
	function trocarPelaMascara(linha, intervalos) {
		let saida = "";
		let posicao = 0;
		for (const [inicio, fim] of intervalos) {
			saida += linha.slice(posicao, inicio) + MASCARA;
			posicao = fim;
		}
		return saida + linha.slice(posicao);
	}
	/** A linha do texto (dada pelo número, a partir de 0) com o valor de cada credencial trocado pela máscara. */
	const linhaMascarada = (linhas, numero) => trocarPelaMascara(linhas[numero] ?? "", credenciaisNaLinha(linhas, numero));
	/**
	* A linha `numero` das `linhas` (do arquivo, em claro) ainda é a `guardada`: igual a ela, ou igual com a
	* máscara no lugar das credenciais (a linha da nota do vault, que vem mascarada). É a conferência de
	* quem volta ao arquivo por uma linha da tela: marcar a tarefa, revelar o trecho da busca.
	*/
	const ehALinhaGuardada = (linhas, numero, guardada) => linhas[numero] !== void 0 && (linhas[numero] === guardada || linhaMascarada(linhas, numero) === guardada);
	const escapar$1 = (palavra) => palavra.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
	/** Alguma das palavras, inteira: "pass" não acha "passo", "senha" não acha "senhas". */
	const algumaDas = (palavras) => new RegExp(`(?<![a-z0-9])(?:${[...new Set(palavras)].map(escapar$1).join("|")})(?![a-z0-9])`);
	/** As palavras de um rótulo de credencial, como aparecem no texto comparável (sem acento, minúsculas). */
	const PALAVRAS_DE_ROTULO = algumaDas([
		...PALAVRAS_DE_CREDENCIAL,
		...SOZINHAS,
		...PARTES_DE_NOME,
		SO_NO_FIM,
		"key",
		"chave",
		"secret"
	]);
	/** As palavras de um par usuário/senha: o usuário conhecido ou o rótulo de usuário. */
	const PALAVRAS_DE_PAR = algumaDas([...USUARIOS_CONHECIDOS, ...ROTULOS_DE_USUARIO]);
	/** O texto como a regra o compara: sem acentos, em minúsculas e sem a marcação que sai do rótulo. */
	const comoARegraVe = (texto) => texto.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[*`"'~[\]]/g, "");
	/** Há um par usuário/senha possível no texto visto: uma barra e uma palavra de par. */
	const comPar = (visto) => visto.includes("/") && PALAVRAS_DE_PAR.test(visto);
	/** O texto visto (`comoARegraVe`) tem alguma palavra que a regra procura; sem ela, não há credencial. */
	const podeTerCredencial = (visto) => comPar(visto) || PALAVRAS_DE_ROTULO.test(visto);
	/**
	* O texto com o valor de cada credencial trocado pela máscara; o rótulo ("Senha:") continua, e os
	* finais de linha (`\n`, `\r\n`, `\r`) ficam como estão.
	*/
	function textoMascarado(texto) {
		const visto = comoARegraVe(texto);
		if (!podeTerCredencial(visto)) return texto;
		const temPar = comPar(visto);
		const partes = texto.split(/(\r\n|\r|\n)/);
		const linhas = partes.filter((_, i) => i % 2 === 0);
		const vistas = visto.split(/\r\n|\r|\n/);
		let rotuloNaTabela = false;
		const pode = linhas.map((linha, n) => {
			const temRotulo = PALAVRAS_DE_ROTULO.test(vistas[n]);
			rotuloNaTabela = ehDeTabela(linha) && (rotuloNaTabela || temRotulo);
			const acima = n > 0 && PALAVRAS_DE_ROTULO.test(vistas[n - 1]);
			return temRotulo || acima || rotuloNaTabela || temPar && comPar(vistas[n]);
		});
		return partes.map((parte, i) => i % 2 === 1 || !pode[i / 2] ? parte : linhaMascarada(linhas, i / 2)).join("");
	}
	/** Chaves no plural que, no frontmatter, guardam credenciais; no texto, "Senhas:" apresenta um assunto. */
	const PLURAIS = /* @__PURE__ */ new Set([
		"senhas",
		"passwords",
		"passwds",
		"pwds",
		"secrets",
		"tokens",
		"credenciais",
		"apikeys",
		"passphrases"
	]);
	/**
	* Debaixo desta chave, todo o valor é credencial: um rótulo claro de credencial, também com `_` ou `-`
	* no lugar dos espaços ("senha", "senha_wifi", "PIN", "chave_privada"), ou o plural, como primeira
	* palavra ou depois de um qualificador ("senhas", "senhas_antigas", "api_tokens"; não "max_tokens").
	*/
	const chavesConferidas = /* @__PURE__ */ new Map();
	function ehChaveDeCredencial(chave) {
		let resposta = chavesConferidas.get(chave);
		if (resposta === void 0) {
			const [primeira = "", segunda = ""] = comparavel(chave).split(/[\s_.-]+/).filter(Boolean);
			resposta = ehRotuloDeCredencial(chave) || /[_-]/.test(chave) && ehRotuloDeCredencial(chave.replace(/[_-]+/g, " ")) || PLURAIS.has(primeira) || QUALIFICADORES.has(primeira) && PLURAIS.has(segunda);
			if (chavesConferidas.size >= 2e3) chavesConferidas.clear();
			chavesConferidas.set(chave, resposta);
		}
		return resposta;
	}
	/** Um objeto do YAML (`{rede: x, senha: y}`), e não uma lista nem uma data. */
	const ehObjetoSimples = (valor) => typeof valor === "object" && valor !== null && !Array.isArray(valor) && !(valor instanceof Date);
	/** O valor simples como texto, como a lâmina o mostra; `null` quando vazio, e para lista e objeto. */
	function textoDoValor(valor) {
		if (typeof valor === "string") return valor.trim() || null;
		if (typeof valor === "number" || typeof valor === "boolean") return String(valor);
		if (valor instanceof Date) return valor.toISOString().slice(0, 10);
		return null;
	}
	/** O texto inteiro é credencial, linha a linha, menos o que não é segredo (o link, a data, a tag depois do valor). */
	function valorInteiro(texto) {
		const intervalos = [];
		let comeco = 0;
		for (const linha of texto.split("\n")) {
			const inteira = aparado(linha, [0, linha.length]);
			if (inteira) for (const [a, b] of foraDoQueNaoESegredo(linha, [inteira])) intervalos.push([comeco + a, comeco + b]);
			comeco += linha.length + 1;
		}
		return intervalos;
	}
	/**
	* As credenciais no texto do valor pela regra do texto, como na linha `chave: texto` ("Senha do cofre:
	* x" escrito no valor, "admin / x"). A chave fica como escrita: o valor começa depois dela.
	*/
	function valorPeloTexto(chave, texto) {
		const prefixo = `${chave}: `;
		const escrito = `${prefixo}${texto}`;
		if (!podeTerCredencial(comoARegraVe(escrito))) return [];
		const linhas = escrito.split("\n");
		const intervalos = [];
		let comeco = -prefixo.length;
		linhas.forEach((linha, numero) => {
			for (const [a, b] of credenciaisNaLinha(linhas, numero)) {
				const de = Math.max(comeco + a, 0);
				if (comeco + b > de) intervalos.push([de, comeco + b]);
			}
			comeco += linha.length + 1;
		});
		return intervalos;
	}
	function montar(chave, valor, montagem, deCredencial) {
		if (Array.isArray(valor)) return montagem.lista(valor.map((item) => montar(chave, item, montagem, deCredencial)));
		const credencial = deCredencial || ehChaveDeCredencial(chave);
		if (ehObjetoSimples(valor)) return montagem.objeto(Object.entries(valor).map(([subchave, item]) => [subchave, montar(subchave, item, montagem, credencial)]));
		const texto = textoDoValor(valor);
		if (texto === null) return montagem.simples(valor, null, []);
		return montagem.simples(valor, texto, credencial ? valorInteiro(texto) : valorPeloTexto(chave, texto));
	}
	/**
	* O valor da propriedade `chave` montado pela regra de onde a máscara entra. Debaixo de uma chave de
	* credencial (`senha: x`, `senha: {atual: x}`, `senhas: [x, y]`), todo o valor é credencial, menos o
	* link; nas outras, o texto passa pela regra do texto como a linha `chave: valor`, e cada subchave de
	* um objeto, com o seu valor (`wifi: {senha: x}` é `senha: x`).
	*/
	const montarOValor = (chave, valor, montagem) => montar(chave, valor, montagem, false);
	const MASCARANDO = {
		simples: (valor, texto, credenciais) => credenciais.length === 0 ? valor : typeof valor === "string" ? trocarPelaMascara(texto, credenciais) : MASCARA,
		lista: (itens) => itens,
		objeto: (entradas) => Object.fromEntries(entradas)
	};
	/** As propriedades com a máscara no lugar do valor de cada credencial; as chaves e o resto ficam iguais. */
	function propriedadesMascaradas(propriedades) {
		return Object.fromEntries(Object.entries(propriedades).map(([chave, valor]) => [chave, montarOValor(chave, valor, MASCARANDO)]));
	}
	/** Junta os intervalos que se sobrepõem, em ordem. */
	function semSobrepor(intervalos) {
		const juntos = [];
		for (const [inicio, fim] of [...intervalos].sort((a, b) => a[0] - b[0])) {
			const ultimo = juntos.at(-1);
			if (ultimo && inicio <= ultimo[1]) ultimo[1] = Math.max(ultimo[1], fim);
			else juntos.push([inicio, fim]);
		}
		return juntos;
	}
	//#endregion
	//#region src/comum/codigo-markdown.ts
	const CERCA_DE_CODIGO = /^ {0,3}(`{3,}|~{3,})/;
	const CODIGO_EM_LINHA = /(?<!`)(`+)(?!`).*?(?<!`)\1(?!`)/g;
	/**
	* Para cada linha, se ela é de um bloco de código cercado (as cercas inclusive). Um bloco fecha com a
	* mesma marca, de tamanho igual ou maior; sem fechamento, vai até o fim do texto.
	*/
	function linhasDeCodigo(linhas) {
		let cerca = null;
		return linhas.map((linha) => {
			const marca = CERCA_DE_CODIGO.exec(linha)?.[1];
			if (cerca !== null) {
				if (marca && marca[0] === cerca[0] && marca.length >= cerca.length) cerca = null;
				return true;
			}
			if (marca) cerca = marca;
			return marca !== void 0;
		});
	}
	/**
	* O texto sem o código: as linhas dos blocos cercados (com as cercas) saem, e cada código em linha
	* vira um espaço. O código em linha não atravessa linhas.
	*/
	function semCodigo(texto) {
		if (!texto.includes("`") && !texto.includes("~")) return texto;
		const linhas = texto.split("\n");
		const deCodigo = linhasDeCodigo(linhas);
		return linhas.filter((_, i) => !deCodigo[i]).map((linha) => linha.replace(CODIGO_EM_LINHA, " ")).join("\n");
	}
	//#endregion
	//#region src/comum/configuracao.ts
	const CAMINHO_DA_CONFIGURACAO = ".eon/config.md";
	const CONFIGURACAO_VAZIA = {
		regrasDeContexto: [],
		avisos: []
	};
	const CONFIGURACAO_INVALIDA = {
		codigo: "configuracao-invalida",
		mensagem: `As preferências em ${CAMINHO_DA_CONFIGURACAO} foram ignoradas: o YAML tem um erro ou "contexto_por_pasta" não está no formato "pasta: contexto". Nenhum contexto é inferido pela pasta até a correção.`
	};
	/** A configuração existe, mas o arquivo não pôde ser lido. */
	const CONFIGURACAO_ILEGIVEL = {
		regrasDeContexto: [],
		avisos: [{
			codigo: "configuracao-ilegivel",
			mensagem: `Não foi possível ler ${CAMINHO_DA_CONFIGURACAO}: nenhum contexto foi inferido pela pasta desta vez.`
		}]
	};
	function lerConfiguracao(conteudo) {
		const { propriedades, problema } = lerMetadados(conteudo);
		const regras = propriedade(propriedades, ["contexto_por_pasta"]);
		const ehMapa = regras !== null && typeof regras === "object" && !Array.isArray(regras);
		if (problema === "yaml-invalido" || regras !== void 0 && !ehMapa) return {
			regrasDeContexto: [],
			avisos: [CONFIGURACAO_INVALIDA]
		};
		const configuracao = {
			regrasDeContexto: [],
			avisos: []
		};
		for (const [pasta, valor] of Object.entries(ehMapa ? regras : {})) {
			const contexto = typeof valor === "string" ? comparavel(valor) : "";
			if (contexto === "profissional" || contexto === "pessoal") configuracao.regrasDeContexto.push({
				pasta: pasta.trim().replace(/^\/+|\/+$/g, ""),
				contexto
			});
			else configuracao.avisos.push({
				codigo: "regra-de-contexto-invalida",
				mensagem: `A regra de contexto da pasta "${pasta}" em ${CAMINHO_DA_CONFIGURACAO} não diz profissional nem pessoal e foi ignorada.`
			});
		}
		return configuracao;
	}
	/** O contexto da regra da pasta mais específica que contém o caminho; `null` se nenhuma se aplica. */
	function contextoPelaPasta(caminho, configuracao) {
		let escolhida = null;
		for (const regra of configuracao.regrasDeContexto) if (caminho.startsWith(`${regra.pasta}/`) && (escolhida === null || regra.pasta.length > escolhida.pasta.length)) escolhida = regra;
		return escolhida?.contexto ?? null;
	}
	//#endregion
	//#region src/comum/vocabulario.ts
	/** O vocabulário de status do plano (PLANO §2.2) — projeto, nota, equipamento e câmera, artigo e sistema. */
	const VOCABULARIO_DE_STATUS = [
		"ideia",
		"ativo",
		"pausado",
		"concluído",
		"arquivado",
		"rascunho",
		"ativa",
		"referência",
		"manutenção",
		"desativado",
		"revisado",
		"desatualizado"
	];
	/** Os tipos do domínio (CONTEXT.md), pelo valor que o EON grava em `tipo:` (PLANO §2.3). */
	const TIPOS = {
		projeto: {
			rotulo: "projeto",
			figura: "hex",
			status: [
				"ideia",
				"ativo",
				"pausado",
				"concluído",
				"arquivado"
			]
		},
		area: {
			rotulo: "área",
			figura: "area",
			artigo: "a"
		},
		atividade: {
			rotulo: "atividade",
			figura: "hex-vazado",
			artigo: "a"
		},
		diaria: {
			rotulo: "diária",
			figura: "diaria",
			sinonimos: ["daily"],
			artigo: "a"
		},
		nota: {
			rotulo: "nota",
			figura: "ponto",
			status: [
				"rascunho",
				"ativa",
				"referência"
			],
			artigo: "a"
		},
		pessoa: {
			rotulo: "pessoa",
			figura: "losango",
			pasta: "3. Resources/Pessoas",
			artigo: null
		},
		setor: {
			rotulo: "setor",
			figura: "setor",
			pasta: "2. Areas/Infraestrutura/Setores"
		},
		equipamento: {
			rotulo: "equipamento",
			figura: "quadrado",
			status: [
				"ativo",
				"manutenção",
				"desativado"
			],
			informado: [
				"em uso",
				"parado",
				"manutenção"
			],
			pasta: "2. Areas/Infraestrutura/Equipamentos"
		},
		camera: {
			rotulo: "câmera",
			figura: "camera",
			status: [
				"ativo",
				"manutenção",
				"desativado"
			],
			informado: [
				"online",
				"offline",
				"sem imagem",
				"manutenção"
			],
			pasta: "2. Areas/Infraestrutura/Câmeras",
			artigo: "a"
		},
		planta: {
			rotulo: "planta",
			figura: "planta",
			pasta: "2. Areas/Infraestrutura/Plantas",
			artigo: "a"
		},
		rotina: {
			rotulo: "rotina",
			figura: "rotina",
			informado: ["ok", "falhou"],
			pasta: "2. Areas/Rotinas",
			artigo: "a"
		},
		prompt: {
			rotulo: "prompt",
			figura: "ferramenta",
			pasta: "3. Resources/Prompts"
		},
		skill: {
			rotulo: "skill",
			figura: "ferramenta",
			pasta: "3. Resources/Skills",
			artigo: "a"
		},
		"modelo-ia": {
			rotulo: "modelo de IA",
			figura: "ferramenta",
			sinonimos: ["modelo de ia"],
			pasta: "3. Resources/Modelos IA"
		},
		app: {
			rotulo: "app",
			figura: "ferramenta",
			pasta: "3. Resources/Apps"
		},
		noticia: {
			rotulo: "notícia",
			figura: "ponto",
			pasta: "00. Inbox/Notícias",
			artigo: "a"
		},
		email: {
			rotulo: "e-mail",
			figura: "ponto",
			sinonimos: ["e-mail"]
		},
		reuniao: {
			rotulo: "reunião",
			figura: "ponto",
			artigo: "a"
		},
		artigo: {
			rotulo: "artigo",
			figura: "artigo",
			status: [
				"rascunho",
				"revisado",
				"desatualizado"
			],
			pasta: "3. Resources/Procedimentos"
		},
		sistema: {
			rotulo: "sistema",
			figura: "setor",
			status: ["ativo", "desativado"],
			pasta: "3. Resources/Sistemas"
		}
	};
	const TIPOS_CONHECIDOS = Object.keys(TIPOS);
	const DEFINICOES = new Map(Object.entries(TIPOS));
	const PELA_GRAFIA = new Map(TIPOS_CONHECIDOS.flatMap((tipo) => {
		return [tipo, ...TIPOS[tipo].sinonimos ?? []].map((grafia) => [grafia, tipo]);
	}));
	/**
	* O tipo que o valor escrito em `tipo:` quer dizer: um `TipoConhecido`, por qualquer grafia aceita
	* (`Câmera`, `daily`); senão, o valor como escrito, em minúsculas.
	*/
	const tipoDoValor = (escrito) => PELA_GRAFIA.get(comparavel(escrito)) ?? escrito.toLowerCase();
	/** Arquivar vale para qualquer nota (ticket 09 da Fase 3): `arquivado` entra no vocabulário de todo tipo. */
	const comArquivado = (status) => status.includes("arquivado") ? status : [...status, "arquivado"];
	const STATUS_POR_TIPO = new Map([...DEFINICOES].flatMap(([tipo, { status }]) => status ? [[tipo, comArquivado(status)]] : []));
	/**
	* O vocabulário de status oferecido para o tipo escrito em `tipo:` (`null` quando a nota não tem):
	* o do tipo, quando ele tem um, com `arquivado`. Nota sem `tipo` (as antigas usam "Em andamento",
	* "Concluído") e tipos sem vocabulário próprio veem todo ele.
	*/
	function statusDoTipo(escrito) {
		if (escrito === null) return VOCABULARIO_DE_STATUS;
		return STATUS_POR_TIPO.get(tipoDoValor(escrito)) ?? VOCABULARIO_DE_STATUS;
	}
	const STATUS_POR_GRAFIA = new Map([
		...VOCABULARIO_DE_STATUS.map((status) => [comparavel(status), status]),
		["em andamento", "ativo"],
		["em desenvolvimento", "ativo"]
	]);
	/** A palavra do vocabulário que o status escrito quer dizer; `null` quando o EON não sabe — nunca inventa. */
	const statusDoValor = (escrito) => STATUS_POR_GRAFIA.get(comparavel(escrito)) ?? null;
	new Set([
		"offline",
		"sem imagem",
		"sem sinal",
		"sem gravação",
		"sem conexão",
		"sem rede",
		"fora do ar",
		"falha",
		"falhou",
		"com falha",
		"erro",
		"com erro",
		"defeito",
		"com defeito",
		"quebrado",
		"quebrada",
		"parado",
		"parada",
		"travado",
		"travada",
		"desligado",
		"desligada"
	].map(comparavel));
	/**
	* As chaves de metadados que o EON lê, cada uma com as variantes que o vault do dono usa, comparáveis
	* (sem acento nem maiúscula: `Title` = `title`). A primeira é a que o EON escreve quando cria a chave.
	*/
	const CHAVES = {
		titulo: ["title", "titulo"],
		tipo: ["tipo"],
		status: ["status"],
		tags: ["tags", "tag"],
		aliases: ["aliases", "alias"],
		contexto: ["contexto"],
		exemplo: ["exemplo"],
		updated: ["updated"],
		/** A data de criação, dos templates do dono (`criado` nos antigos). */
		created: ["created", "criado"],
		/** O começo de um projeto, em ISO: a saúde do projeto conta o tempo corrido dele (projetos/saude-do-projeto.ts); sem ele, o `created`. */
		inicio: ["inicio"],
		link: ["link"],
		cssclasses: ["cssclasses"],
		/**
		* O prazo, em ISO: `prazo` em projetos e atividades (o vault do dono ainda não tem prazos; o de
		* exemplo usa esta) e `vencimento` (a conta, o seguro). comum/situacao.ts: prazoDaNota.
		*/
		prazo: ["prazo", "vencimento"],
		/** O dia marcado (a reunião, a manutenção, a consulta), em ISO. comum/situacao.ts: dataMarcada. */
		dataMarcada: ["data"],
		/** O status informado pelo dono (ADR-0006, PLANO §2.4): câmera, equipamento e rotina. status/status-com-origem.ts. */
		statusInformado: ["status_informado"],
		/** Quando o status foi informado, em ISO. */
		statusInformadoEm: ["status_informado_em"],
		/** A hora marcada nesse dia (`14:00`), à parte da data. comum/situacao.ts: horaMarcada. */
		horaMarcada: ["hora"],
		/** O e-mail de uma pessoa: os participantes de um convite são achados por ele (importar/importacao.ts). */
		email: ["email", "e-mail"],
		/** O endereço do app, que abre numa aba nova; na lâmina, vira link (comum/endereco-da-web.ts). */
		url: ["url"],
		/** O agrupamento dos apps no Lançador ("IA", "câmeras"). */
		categoria: ["categoria"],
		/** O app de um prompt, que abre depois da cópia: a nota do app (`[[Claude na web]]`) ou o endereço. */
		app: ["app"],
		/** O comando de uma skill (`/relatorio-semanal`), que o Lançador copia. */
		comando: ["comando"],
		/** A ferramenta de IA onde a skill roda (Claude Code, Codex). */
		ferramenta: ["ferramenta"]
	};
	/** Chaves que são listas mesmo vazias (`tags:` do template), como no Obsidian. */
	const CHAVES_DE_LISTA = [
		...CHAVES.tags,
		...CHAVES.aliases,
		...CHAVES.link,
		...CHAVES.cssclasses
	];
	//#endregion
	//#region src/comum/nota.ts
	const AVISO = {
		"sem-metadados": () => "Nota sem metadados: o título vem do nome do arquivo e o contexto, da pasta.",
		"yaml-invalido": () => "Os metadados desta nota têm um erro de YAML e foram ignorados; o texto continua legível. Corrija no Obsidian ou num editor de texto.",
		"contexto-nao-reconhecido": (valor) => `O contexto "${valor}" não é profissional nem pessoal; o EON usou a regra da pasta, quando há.`,
		ilegivel: () => "Não foi possível ler este arquivo agora; ele será lido de novo na próxima abertura do vault."
	};
	const aviso = (codigo, valor = "") => ({
		codigo,
		mensagem: AVISO[codigo](valor)
	});
	/** Sem `tipo`, a nota é do tipo nota. */
	const tipoDa = (valor) => valor === null ? "nota" : tipoDoValor(valor);
	/** Itens de uma propriedade que pode vir como lista ou como texto único. */
	function itens(valor) {
		return (Array.isArray(valor) ? valor : [valor]).flatMap((item) => textoSimples(item) ?? []);
	}
	/** Tags escritas no frontmatter: em lista ou num texto separado por vírgulas ou espaços, com ou sem `#`. */
	const tagsDaPropriedade = (valor) => itens(valor).flatMap((item) => item.split(/[,\s]+/).map((tag) => tag.replace(/^#+/, "")).filter(Boolean));
	const tagsDoTexto = (corpo) => tagsNoTexto(semCodigo(corpo)).map((tag) => tag.nome);
	/**
	* As tags (em minúsculas) que são o valor de uma credencial ("Senha do switch: #Casa2026"): as que a
	* máscara tirou de uma linha. A tag comum na linha da senha ("Senha: x #infra") fica fora da máscara
	* (credenciais.ts) e não sai. Só as linhas que a máscara mudou, fora do código, são comparadas.
	*/
	function tagsNaCredencial(corpo, mascarado) {
		const naCredencial = /* @__PURE__ */ new Set();
		if (mascarado === corpo || !corpo.includes("#")) return naCredencial;
		const claras = corpo.split("\n");
		const mascaradas = mascarado.split("\n");
		const deCodigo = linhasDeCodigo(claras);
		claras.forEach((linha, i) => {
			if (linha === mascaradas[i] || deCodigo[i] || !linha.includes("#")) return;
			const restam = /* @__PURE__ */ new Map();
			for (const tag of tagsDoTexto(mascaradas[i] ?? "")) restam.set(tag.toLowerCase(), (restam.get(tag.toLowerCase()) ?? 0) + 1);
			for (const tag of tagsDoTexto(linha)) {
				const comparada = tag.toLowerCase();
				const quantas = restam.get(comparada) ?? 0;
				if (quantas > 0) restam.set(comparada, quantas - 1);
				else naCredencial.add(comparada);
			}
		});
		return naCredencial;
	}
	function semRepetir(tags) {
		const vistas = /* @__PURE__ */ new Set();
		return tags.filter((tag) => {
			const comparada = tag.toLowerCase();
			if (vistas.has(comparada)) return false;
			vistas.add(comparada);
			return true;
		});
	}
	function statusDo(original) {
		if (original === null) return null;
		return {
			original,
			normalizado: statusDoValor(original)
		};
	}
	function contextoDo(valor) {
		const contexto = valor === null ? null : comparavel(valor);
		return contexto === "profissional" || contexto === "pessoal" ? contexto : null;
	}
	function interpretarNota(caminho, lido, configuracao) {
		const nome = nomeDaNota(caminho);
		const { propriedades, problema, corpo } = lerMetadados(lido.texto);
		const avisos = problema ? [aviso(problema)] : [];
		const titulo = textoSimples(propriedade(propriedades, CHAVES.titulo)) ?? nome;
		const tipo = tipoDa(textoSimples(propriedade(propriedades, CHAVES.tipo)));
		const status = statusDo(textoSimples(propriedade(propriedades, CHAVES.status)));
		const aliases = itens(propriedade(propriedades, CHAVES.aliases));
		const texto = textoMascarado(corpo);
		const naCredencial = tagsNaCredencial(corpo, texto);
		const tags = semRepetir([...tagsDaPropriedade(propriedade(propriedades, CHAVES.tags)), ...tagsDoTexto(corpo)]).filter((tag) => !naCredencial.has(tag.toLowerCase()));
		const contextoEscrito = textoSimples(propriedade(propriedades, CHAVES.contexto));
		const declarado = contextoDo(contextoEscrito);
		if (contextoEscrito !== null && declarado === null) avisos.push(aviso("contexto-nao-reconhecido", contextoEscrito));
		const inferido = declarado ? null : contextoPelaPasta(caminho, configuracao);
		const contexto = declarado ? {
			valor: declarado,
			inferido: false
		} : inferido ? {
			valor: inferido,
			inferido: true
		} : null;
		const exemplo = textoSimples(propriedade(propriedades, CHAVES.exemplo))?.toLowerCase() === "true" || tags.some((tag) => tag.toLowerCase() === "exemplo");
		return {
			caminho,
			nome,
			titulo,
			tipo,
			contexto,
			status,
			tags,
			tagNaCredencial: naCredencial.size > 0,
			aliases,
			exemplo,
			propriedades: propriedadesMascaradas(propriedades),
			texto,
			versao: lido.versao,
			avisos
		};
	}
	/** A nota cujo arquivo foi listado mas não pôde ser lido: aparece pelo nome, com aviso. */
	function notaIlegivel(caminho, versao, configuracao) {
		return {
			...interpretarNota(caminho, {
				texto: "",
				versao
			}, configuracao),
			avisos: [aviso("ilegivel")]
		};
	}
	//#endregion
	//#region src/comum/pastas.ts
	const PASTAS_PADRAO = {
		inbox: "00. Inbox",
		bruto: "01. Bruto"
	};
	const NOMES = {
		inbox: "Inbox",
		bruto: "Bruto"
	};
	const ONDE$1 = `"pastas" (${CAMINHO_DA_CONFIGURACAO})`;
	const VALEM_AS_PADRAO = `valem as pastas padrão, ${PASTAS_PADRAO.inbox} e ${PASTAS_PADRAO.bruto}`;
	/** O caminho está dentro da pasta, em qualquer profundidade (a pasta inteira, sem diferença de maiúsculas). */
	const dentroDaPasta = (caminho, pasta) => paraComparar(caminho).startsWith(`${paraComparar(pasta)}/`);
	/** A pasta relativa sem as barras das pontas; `null` se vazia, oculta, com `..` ou que não é texto. */
	function pastaValida$2(valor) {
		if (typeof valor !== "string") return null;
		const partes = valor.trim().replace(/^\/+|\/+$/g, "").split("/").map((parte) => parte.trim());
		return partes.every((parte) => parte !== "" && !parte.startsWith(".") && !parte.includes("\\")) ? partes.join("/") : null;
	}
	/** As pastas de entrada, da chave `pastas` das preferências do vault. */
	function lerPastas(chaves) {
		const nomeDaChave = Object.keys(chaves).find((nome) => comparavel(nome) === "pastas");
		if (nomeDaChave === void 0) return {
			pastas: PASTAS_PADRAO,
			padrao: true,
			avisos: []
		};
		const valor = chaves[nomeDaChave];
		if (valor === null || typeof valor !== "object" || Array.isArray(valor)) return {
			pastas: PASTAS_PADRAO,
			padrao: false,
			avisos: [`"pastas" em ${CAMINHO_DA_CONFIGURACAO} não está no formato combinado (inbox e bruto, um por linha); ${VALEM_AS_PADRAO}.`]
		};
		const pastas = { ...PASTAS_PADRAO };
		const avisos = [];
		for (const [nome, escrito] of Object.entries(valor)) {
			const qual = Object.keys(NOMES).find((k) => k === comparavel(nome));
			if (!qual) {
				avisos.push(`"${nome}" em ${ONDE$1} não é uma pasta que o EON conheça (use inbox e bruto) e foi ignorada.`);
				continue;
			}
			const pasta = pastaValida$2(escrito);
			if (pasta === null) avisos.push(`A pasta do ${NOMES[qual]} em ${ONDE$1} precisa ser uma pasta visível do vault, como "${PASTAS_PADRAO[qual]}"; vale o padrão, ${PASTAS_PADRAO[qual]}.`);
			else pastas[qual] = pasta;
		}
		const [inbox, bruto] = [paraComparar(pastas.inbox), paraComparar(pastas.bruto)];
		if (inbox === bruto || inbox.startsWith(`${bruto}/`) || bruto.startsWith(`${inbox}/`)) return {
			pastas: PASTAS_PADRAO,
			padrao: false,
			avisos: [...avisos, `As pastas do Inbox e do Bruto em ${ONDE$1} precisam ser separadas, uma fora da outra; ${VALEM_AS_PADRAO}.`]
		};
		return {
			pastas,
			padrao: false,
			avisos
		};
	}
	//#endregion
	//#region src/comum/formatacao.ts
	/** O número com dois dígitos (`9` → `09`). */
	const doisDigitos = (n) => String(n).padStart(2, "0");
	/** A data local em ISO, `aaaa-mm-dd` (PLANO §2.2). */
	const dataIso = (data) => `${data.getFullYear()}-${doisDigitos(data.getMonth() + 1)}-${doisDigitos(data.getDate())}`;
	/** O número com o separador de milhar (`5.000`). */
	const numero = (n) => n.toLocaleString("pt-BR");
	/** A ordem alfabética das listas: sem diferença de maiúsculas e acentos, e números pelo valor (CAM-2 antes de CAM-10). */
	const ordemAlfabetica = new Intl.Collator("pt-BR", {
		sensitivity: "base",
		numeric: true
	});
	//#endregion
	//#region src/comum/datas.ts
	const ISO = /^(\d{4})-(\d{2})-(\d{2})$/;
	const UM_DIA = 864e5;
	/** O dia em milissegundos UTC; `null` se a data não existe (30 de fevereiro, mês 13). */
	function emUtc(data) {
		const partes = ISO.exec(data);
		if (!partes) return null;
		const [ano, mes, dia] = [
			Number(partes[1]),
			Number(partes[2]),
			Number(partes[3])
		];
		const ms = Date.UTC(ano, mes - 1, dia);
		const volta = new Date(ms);
		return volta.getUTCFullYear() === ano && volta.getUTCMonth() === mes - 1 && volta.getUTCDate() === dia ? ms : null;
	}
	/** A data de um instante UTC. */
	function deUtc(ms) {
		const dia = new Date(ms);
		return `${dia.getUTCFullYear()}-${doisDigitos(dia.getUTCMonth() + 1)}-${doisDigitos(dia.getUTCDate())}`;
	}
	/** `AAAA-MM-DD` de um dia que existe. */
	const dataValida = (data) => emUtc(data) !== null;
	/** Quantos dias de `de` até `ate` (negativo quando `ate` vem antes). As duas datas precisam ser válidas. */
	function diasEntre(de, ate) {
		return Math.round((emUtc(ate) - emUtc(de)) / UM_DIA);
	}
	/** A data `dias` depois de `data` (antes, se negativo). */
	function somarDias(data, dias) {
		return deUtc(emUtc(data) + dias * UM_DIA);
	}
	/** A data curta, como o dono lê: `22/10`. */
	const diaEMes = (data) => `${data.slice(8, 10)}/${data.slice(5, 7)}`;
	/** A data curta com o ano quando ele não é o de `hoje`: `22/10`, `22/10/2025`. */
	const diaCurto = (data, hoje) => data.slice(0, 4) === hoje.slice(0, 4) ? diaEMes(data) : `${diaEMes(data)}/${data.slice(0, 4)}`;
	/** O dia da semana, de 0 (domingo) a 6 (sábado). */
	const diaDaSemana = (data) => new Date(emUtc(data)).getUTCDay();
	/**
	* A data escrita numa propriedade (`prazo`, `vencimento`, `data`, `status_informado_em`): ISO, com ou
	* sem hora depois (`2026-10-30`, `2026-10-30T10:00`, `2026-10-30 10:00`), ou o Date que o YAML às vezes
	* devolve. `null` sem uma data que o EON entenda — ele não adivinha `30/10/2026`.
	*/
	function dataDaPropriedade(valor) {
		if (valor instanceof Date) return Number.isNaN(valor.getTime()) ? null : deUtc(valor.getTime());
		if (typeof valor !== "string") return null;
		const data = textoSimples(valor)?.match(/^(\d{4}-\d{2}-\d{2})(?:$|[T ])/)?.[1];
		return data && dataValida(data) ? data : null;
	}
	//#endregion
	//#region src/comum/situacao.ts
	/** Os tipos que ficam no anel externo, o das ferramentas (PLANO §1.1). */
	const TIPOS_DE_FERRAMENTA = /* @__PURE__ */ new Set([
		"app",
		"prompt",
		"skill",
		"modelo-ia"
	]);
	const ehFerramenta = (tipo) => TIPOS_DE_FERRAMENTA.has(tipo);
	/** O nome de uma pasta sem o número da frente (`2. Areas` → `Areas`, `00. Inbox` → `Inbox`). */
	const semNumero = (pasta) => pasta.replace(/^\d+[.)_-]?\s*/, "") || pasta;
	const PASTAS_DE_ARQUIVO = /* @__PURE__ */ new Set([
		"archives",
		"archive",
		"arquivo",
		"arquivos",
		"arquivados"
	]);
	/** A nota mora na pasta de arquivo do vault (`4. Archives`, `Arquivo`): saiu do que está ativo. */
	function naPastaDeArquivo(caminho) {
		const barra = caminho.indexOf("/");
		return barra > 0 && PASTAS_DE_ARQUIVO.has(comparavel(semNumero(caminho.slice(0, barra))));
	}
	const PASTAS_DE_PROJETOS = /* @__PURE__ */ new Set(["projects", "projetos"]);
	/**
	* A pasta de cima é a dos projetos: o nome, sem o número, é Projects ou Projetos (`1. Projects`). Cada
	* subpasta direta dela é um projeto (Fase 4: o bloco Projetos, ticket 05; o normalizar, ticket 06).
	*/
	const ehPastaDeProjetos = (pasta) => !pasta.includes("/") && PASTAS_DE_PROJETOS.has(comparavel(semNumero(pasta)));
	const STATUS_ENCERRADOS = /* @__PURE__ */ new Set([
		"concluído",
		"arquivado",
		"desativado"
	]);
	/**
	* Concluída, arquivada ou desativada pelo status, ou guardada na pasta de arquivo: o que ela tem de
	* prazo ou de tarefa datada não pede mais nada, e ela não fica nos anéis do que está ativo.
	*/
	const encerrada = (nota) => STATUS_ENCERRADOS.has(nota.status?.normalizado ?? "") || naPastaDeArquivo(nota.caminho);
	/**
	* O prazo da nota: a propriedade `prazo` (projetos e atividades) ou `vencimento` (a conta, o seguro),
	* em ISO, com ou sem hora; `null` sem prazo que o EON entenda.
	*/
	const prazoDaNota = (nota) => dataDaPropriedade(propriedade(nota.propriedades, CHAVES.prazo));
	/**
	* A data marcada na nota (propriedade `data`, em ISO, com ou sem hora): o dia da reunião, da
	* manutenção, da consulta. Passada, é histórico, não atraso (ticket 04); `null` sem data que o EON entenda.
	*/
	const dataMarcada = (nota) => dataDaPropriedade(propriedade(nota.propriedades, CHAVES.dataMarcada));
	/**
	* A hora marcada na nota, em minutos desde a meia-noite: a propriedade `hora` (`14:00`, `9:30`, `14h`,
	* `14h30`; a da reunião importada do convite) ou, sem ela, a hora escrita na `data`
	* (`2026-10-22T14:30`); `null` sem hora que o EON entenda — o dia inteiro.
	*/
	function horaMarcada(nota) {
		const hora = textoSimples(propriedade(nota.propriedades, CHAVES.horaMarcada))?.match(/^(\d{1,2})(?::(\d{2})|h(\d{2})?)$/i);
		const naData = hora ? null : textoSimples(propriedade(nota.propriedades, CHAVES.dataMarcada))?.match(/^\d{4}-\d{2}-\d{2}[T ](\d{2}):(\d{2})/);
		const [horas, minutos] = hora ? [Number(hora[1]), Number(hora[2] ?? hora[3] ?? 0)] : naData ? [Number(naData[1]), Number(naData[2])] : [NaN, NaN];
		return horas <= 23 && minutos <= 59 ? horas * 60 + minutos : null;
	}
	//#endregion
	//#region src/edicao/propriedades.ts
	const VARIANTES = {
		status: CHAVES.status,
		tags: CHAVES.tags,
		contexto: CHAVES.contexto,
		updated: CHAVES.updated
	};
	const ehEmYaml = (valor) => valor !== null && typeof valor === "object" && "emYaml" in valor;
	/** O pedido não põe nada na chave: ela fica vazia, sai, ou (ausente) continua ausente. */
	const naoPoeNada = (valor) => valor === null || (ehEmYaml(valor) ? valor.emYaml === "" : valor.length === 0);
	const CORRIJA_NO_TEXTO = "Para editar as propriedades por campos, corrija-o no texto da nota (ou no Obsidian).";
	function analisar(texto) {
		const bom = bomDe(texto).length;
		const { yaml } = separar(texto.slice(bom));
		if (yaml === null) return { tipo: "sem-frontmatter" };
		const inicio = texto.indexOf("\n", bom) + 1;
		const documento = parseDocument(yaml, { prettyErrors: false });
		const [erro] = documento.errors;
		if (erro) return {
			tipo: "recusado",
			motivo: `O YAML dos metadados tem um erro na linha ${2 + (yaml.slice(0, erro.pos[0]).match(/\n/g)?.length ?? 0)}. ${CORRIJA_NO_TEXTO}`
		};
		const mapa = documento.contents;
		if (mapa !== null && (!isMap(mapa) || mapa.flow)) return {
			tipo: "recusado",
			motivo: `Os metadados não estão no formato “chave: valor”, um por linha. ${CORRIJA_NO_TEXTO}`
		};
		return {
			tipo: "com-frontmatter",
			frontmatter: {
				inicio,
				yaml,
				pares: mapa?.items ?? [],
				propriedades: documento.toJS() ?? {}
			}
		};
	}
	const chaveDoPar = (par) => isScalar(par.key) ? String(par.key.value) : null;
	/** O valor como o dono o vê num campo: o texto, ou como está escrito quando é número ou booleano. */
	function textoDoNo(no, yaml) {
		if (no.value === null || no.value === void 0) return "";
		if (typeof no.value === "string") return no.value;
		return yaml.slice(no.range[0], no.range[1]);
	}
	/** Valor simples que dá para trocar no lugar: escalar numa linha só, sem âncora nem marca de tipo. */
	function simples(no, yaml) {
		if (!isScalar(no) || no.anchor || no.tag || !no.range) return false;
		if (no.type !== "PLAIN" && no.type !== "QUOTE_SINGLE" && no.type !== "QUOTE_DOUBLE") return false;
		return !/[\r\n]/.test(yaml.slice(no.range[0], no.range[1]));
	}
	/**
	* Lista de valores simples que dá para editar no lugar: em fluxo numa linha só, ou em bloco com um
	* item por linha (`- item`).
	*/
	function listaSimples(no, yaml) {
		if (!isSeq(no) || no.anchor || no.tag || !no.range) return false;
		if (!no.items.every((item) => simples(item, yaml))) return false;
		if (no.flow) return !/[\r\n]/.test(yaml.slice(no.range[0], no.range[1]));
		return no.items.every((item, i, itens) => {
			const hifen = indicadorAntes(yaml, item.range[0], false);
			return hifen >= 0 && yaml[hifen] === "-" && !yaml.slice(inicioDaLinha(yaml, hifen), hifen).trim() && (i === 0 || inicioDaLinha(yaml, hifen) > itens[i - 1].range[1]);
		});
	}
	function propriedadeSimples(par, yaml) {
		const chave = chaveDoPar(par);
		if (chave === null) return {
			chave: String(par.key),
			forma: "outra"
		};
		const no = par.value;
		if (simples(no, yaml)) {
			if (no.value === null && no.range[0] === no.range[1] && CHAVES_DE_LISTA.includes(comparavel(chave))) return {
				chave,
				forma: "lista",
				valor: []
			};
			return {
				chave,
				forma: "texto",
				valor: textoDoNo(no, yaml)
			};
		}
		if (listaSimples(no, yaml)) return {
			chave,
			forma: "lista",
			valor: no.items.filter((item) => item.value !== null).map((item) => textoDoNo(item, yaml))
		};
		return {
			chave,
			forma: "outra"
		};
	}
	/** As propriedades da nota para os campos, ou por que não dá para editá-las por campos. */
	function lerPropriedades(texto) {
		const analise = analisar(texto);
		if (analise.tipo === "recusado") return analise;
		const { yaml, pares, propriedades } = analise.tipo === "com-frontmatter" ? analise.frontmatter : {
			yaml: "",
			pares: [],
			propriedades: {}
		};
		const lidas = pares.map((par) => propriedadeSimples(par, yaml));
		const doCampo = (campo) => {
			const chave = chaveDaPropriedade(propriedades, VARIANTES[campo]);
			return lidas.find((lida) => lida.chave === chave) ?? null;
		};
		return {
			tipo: "editaveis",
			propriedades: lidas,
			campos: {
				status: doCampo("status"),
				tags: doCampo("tags"),
				contexto: doCampo("contexto"),
				updated: doCampo("updated")
			},
			statusDoTipo: statusDoTipo(textoSimples(propriedade(propriedades, CHAVES.tipo)))
		};
	}
	/**
	* O texto serve sem aspas naquele lugar: o YAML o lê de volta como o mesmo texto, sem comentário
	* nem estrutura (`[[Nota]]`, `a #b`, `a: b` — e vírgulas, numa lista em fluxo — pedem aspas). Número
	* e booleano (`true`, `007`) só ficam sem aspas no lugar de um valor que já é número ou booleano.
	*/
	function serveSemAspas(valor, lugar, atual) {
		if (!valor || valor !== valor.trim() || /[\r\n]/.test(valor)) return false;
		const fonte = lugar === "fluxo" ? `[${valor}]` : `k: ${valor}`;
		const prova = parseDocument(fonte, { prettyErrors: false });
		if (prova.errors.length > 0) return false;
		const raiz = prova.contents;
		const no = isMap(raiz) && raiz.items.length === 1 ? raiz.items[0].value : isSeq(raiz) && raiz.items.length === 1 ? raiz.items[0] : null;
		return isScalar(no) && no.type === "PLAIN" && (typeof no.value === "string" || typeof atual !== "string" && atual !== null && typeof no.value === typeof atual) && !no.comment && !no.anchor && !no.tag && fonte.slice(no.range[0], no.range[1]) === valor;
	}
	/**
	* O valor escrito em YAML no estilo de aspas pedido; sem aspas só quando isso não muda o valor.
	* `atual` é o valor que ele substitui (número continua número).
	*/
	function escrever(valor, estilo, lugar = "bloco", atual = "") {
		if (estilo === "QUOTE_SINGLE" && !/[\r\n]/.test(valor)) return `'${valor.replace(/'/g, "''")}'`;
		if (estilo !== "QUOTE_DOUBLE" && serveSemAspas(valor, lugar, atual)) return valor;
		return JSON.stringify(valor);
	}
	/**
	* A posição do indicador que antecede o valor — os dois-pontos da chave ou o hífen do item —,
	* pulando espaços (e quebras de linha, quando o valor pode estar na linha seguinte); -1 se não há.
	*/
	function indicadorAntes(yaml, posicao, atravessarLinhas) {
		const espacos = atravessarLinhas ? /[ \t\r\n]/ : /[ \t]/;
		let i = posicao - 1;
		while (i >= 0 && espacos.test(yaml[i])) i--;
		return yaml[i] === ":" || yaml[i] === "-" ? i : -1;
	}
	const inicioDaLinha = (yaml, posicao) => yaml.lastIndexOf("\n", posicao - 1) + 1;
	/** O começo da linha seguinte à da posição (o fim do YAML, se ela é a última). */
	function proximaLinha(yaml, posicao) {
		const quebra = yaml.indexOf("\n", posicao);
		return quebra < 0 ? yaml.length : quebra + 1;
	}
	/** O fim da linha da posição, antes do final de linha. */
	function fimDaLinha(yaml, posicao) {
		const quebra = yaml.indexOf("\n", posicao);
		if (quebra < 0) return yaml.length;
		return yaml[quebra - 1] === "\r" ? quebra - 1 : quebra;
	}
	const coluna = (yaml, posicao) => posicao - inicioDaLinha(yaml, posicao);
	/** A troca que põe `escrito` (já em YAML; `''` para esvaziar) no lugar do valor do nó. */
	function trocaDoValor(no, yaml, escrito) {
		const [inicio, fim] = no.range;
		if (escrito === "") {
			const indicador = indicadorAntes(yaml, inicio, true);
			return indicador < 0 ? null : {
				inicio: indicador + 1,
				fim,
				texto: ""
			};
		}
		if (inicio < fim) return {
			inicio,
			fim,
			texto: escrito
		};
		const indicador = indicadorAntes(yaml, inicio, false);
		if (indicador < 0) return null;
		let depois = indicador + 1;
		while (yaml[depois] === " " || yaml[depois] === "	") depois++;
		const comentario = yaml[depois] === "#";
		return {
			inicio: indicador + 1,
			fim: depois,
			texto: ` ${escrito}${comentario ? " " : ""}`
		};
	}
	/**
	* Quais itens ficam e onde entram os valores para a lista passar a ser `valores`: ficam os itens da
	* maior sequência em comum com os valores, na ordem (reordenar move só o item movido; acrescentar e
	* tirar mexem só no item); cada valor que entra vai antes do próximo item que fica, ou no fim. Os
	* itens vazios (`- ` do template) não aparecem nos campos e ficam onde estão.
	*/
	function planejar(itens, yaml, valores) {
		const textos = itens.map((item) => item.value === null ? null : textoDoNo(item, yaml));
		const [n, m] = [itens.length, valores.length];
		const emComum = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
		for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) emComum[i][j] = textos[i] !== null && textos[i] === valores[j] ? emComum[i + 1][j + 1] + 1 : Math.max(emComum[i + 1][j], emComum[i][j + 1]);
		const fica = textos.map((texto) => texto === null);
		const item = valores.map(() => null);
		for (let i = 0, j = 0; i < n && j < m;) if (textos[i] !== null && textos[i] === valores[j] && emComum[i][j] === emComum[i + 1][j + 1] + 1) {
			fica[i] = true;
			item[j++] = i++;
		} else if (emComum[i + 1][j] >= emComum[i][j + 1]) i++;
		else j++;
		const antes = /* @__PURE__ */ new Map();
		const noFim = [];
		valores.forEach((valor, j) => {
			if (item[j] !== null) return;
			const proximo = item.slice(j + 1).find((i) => i !== null);
			if (proximo === void 0 || proximo === null) noFim.push(valor);
			else antes.set(proximo, [...antes.get(proximo) ?? [], valor]);
		});
		return {
			fica,
			item,
			antes,
			noFim
		};
	}
	/**
	* Os itens que saem, pelo texto: o valor que sai de um lugar e entra em outro (o item movido) leva
	* o que estava escrito — as aspas e, na lista em bloco, o comentário da linha.
	*/
	function saidosPorTexto(itens, yaml, fica) {
		const saidos = /* @__PURE__ */ new Map();
		itens.forEach((item, i) => {
			if (fica[i]) return;
			const texto = textoDoNo(item, yaml);
			saidos.set(texto, [...saidos.get(texto) ?? [], item]);
		});
		return (valor) => saidos.get(valor)?.shift() ?? null;
	}
	/** As aspas do último item preenchido — os itens novos seguem os que já estão na lista. */
	function estiloDosItens(itens) {
		for (let i = itens.length - 1; i >= 0; i--) if (itens[i].value !== null) return itens[i].type;
	}
	/**
	* Lista em bloco (`- item` por linha): o item que sai perde a linha (com o comentário dela); o que
	* entra antes de um item que fica ganha uma linha logo acima dele; os do fim preenchem primeiro os
	* itens vazios do fim e depois entram em linhas novas depois do último item — com a indentação e as
	* aspas dos que já estão lá. O item movido leva a própria linha, com o comentário.
	*/
	function trocasNaListaEmBloco(lista, yaml, valores) {
		const itens = lista.items;
		const { fica, antes, noFim } = planejar(itens, yaml, valores);
		const saido = saidosPorTexto(itens, yaml, fica);
		const estilo = estiloDosItens(itens);
		const final = crlfSeHouver(yaml);
		const hifenDe = (item) => indicadorAntes(yaml, item.range[0], false);
		/** A linha do valor, sem o final: a do item que saiu com esse texto, ou uma nova com o `recuo`. */
		const linhaDe = (valor, recuo) => {
			const movido = saido(valor);
			if (movido) return yaml.slice(inicioDaLinha(yaml, hifenDe(movido)), fimDaLinha(yaml, movido.range[1]));
			return `${recuo}- ${escrever(valor, estilo)}`;
		};
		const trocas = [];
		itens.forEach((item, i) => {
			if (!fica[i]) trocas.push({
				inicio: inicioDaLinha(yaml, item.range[0]),
				fim: proximaLinha(yaml, item.range[1]),
				texto: ""
			});
		});
		for (const [i, entram] of antes) {
			const linha = inicioDaLinha(yaml, hifenDe(itens[i]));
			const recuo = yaml.slice(linha, hifenDe(itens[i]));
			trocas.push({
				inicio: linha,
				fim: linha,
				texto: entram.map((valor) => linhaDe(valor, recuo) + final).join("")
			});
		}
		const novos = [...noFim];
		let depoisDoUltimo = 0;
		itens.forEach((item, i) => {
			if (fica[i] && item.value !== null) depoisDoUltimo = i + 1;
		});
		for (const vazio of itens.slice(depoisDoUltimo).filter((item) => item.value === null)) {
			if (novos.length === 0 || itens.some((item, i) => !fica[i] && textoDoNo(item, yaml) === novos[0])) break;
			const troca = trocaDoValor(vazio, yaml, escrever(novos[0], estilo));
			if (!troca) break;
			trocas.push(troca);
			novos.shift();
		}
		if (novos.length === 0) return trocas;
		const ultimo = itens[itens.length - 1];
		const recuo = yaml.slice(inicioDaLinha(yaml, hifenDe(ultimo)), hifenDe(ultimo));
		const depois = proximaLinha(yaml, ultimo.range[1]);
		const semQuebra = !yaml.slice(0, depois).endsWith("\n");
		const linhas = novos.map((valor) => linhaDe(valor, recuo));
		const texto = semQuebra ? final + linhas.join(final) : linhas.map((linha) => linha + final).join("");
		trocas.push({
			inicio: depois,
			fim: depois,
			texto
		});
		return trocas;
	}
	/**
	* Lista em fluxo (`[a, b]`, numa linha só): o item que sai leva junto o separador; o que entra antes
	* de um item que fica vai logo antes dele; os do fim, depois do último item que fica — com o
	* separador e as aspas da própria lista. O item movido leva as aspas dele.
	*/
	function trocasNaListaEmFluxo(lista, yaml, valores) {
		const itens = lista.items;
		const { fica, antes, noFim } = planejar(itens, yaml, valores);
		const saido = saidosPorTexto(itens, yaml, fica);
		const separador = itens.length >= 2 ? yaml.slice(itens[0].range[1], itens[1].range[0]) : ", ";
		const estilo = estiloDosItens(itens);
		const escrito = (valor) => {
			const movido = saido(valor);
			return movido ? yaml.slice(movido.range[0], movido.range[1]) : escrever(valor, estilo, "fluxo");
		};
		const novos = noFim;
		const trocas = [];
		for (const [i, entram] of antes) {
			const inicio = itens[i].range[0];
			trocas.push({
				inicio,
				fim: inicio,
				texto: entram.map((valor) => escrito(valor) + separador).join("")
			});
		}
		let quantosFicam = itens.length;
		while (quantosFicam > 0 && !fica[quantosFicam - 1]) quantosFicam--;
		itens.slice(0, quantosFicam).forEach((item, i) => {
			if (!fica[i]) trocas.push({
				inicio: item.range[0],
				fim: itens[i + 1].range[0],
				texto: ""
			});
		});
		const inicio = quantosFicam > 0 ? itens[quantosFicam - 1].range[1] : itens.length > 0 ? itens[0].range[0] : lista.range[0] + 1;
		const fim = quantosFicam < itens.length ? itens[itens.length - 1].range[1] : inicio;
		const entram = novos.map(escrito).join(separador);
		const texto = novos.length > 0 && quantosFicam > 0 ? separador + entram : entram;
		if (inicio !== fim || texto) trocas.push({
			inicio,
			fim,
			texto
		});
		return trocas;
	}
	/** A escrita do frontmatter da nota `texto`; o YAML vazio usa o final de linha da nota. */
	function escritaDo(frontmatter, texto) {
		const { yaml, pares } = frontmatter;
		const primeira = pares[0]?.key;
		let recuoDasListas = "  ";
		for (const par of pares) {
			if (!listaSimples(par.value, yaml) || par.value.flow || !isScalar(par.key)) continue;
			const item = par.value.items[0];
			if (!item) continue;
			const recuo = coluna(yaml, indicadorAntes(yaml, item.range[0], false)) - coluna(yaml, par.key.range[0]);
			if (recuo >= 0) {
				recuoDasListas = " ".repeat(recuo);
				break;
			}
		}
		return {
			yaml,
			final: crlfSeHouver(yaml || texto),
			recuoDasChaves: primeira?.range ? " ".repeat(coluna(yaml, primeira.range[0])) : "",
			recuoDasListas
		};
	}
	const NAO_E_SIMPLES = (chave) => `"${chave}" não é um valor simples nem uma lista de valores simples (é um mapa, um texto de várias linhas ou usa âncora do YAML); edite-a pelo texto.`;
	/** As trocas para o par passar a valer `valor`, ou o motivo de não dar. */
	function trocasDoPar(par, chave, valor, escrita) {
		const { yaml } = escrita;
		const no = par.value;
		if (listaSimples(no, yaml)) {
			if (typeof valor === "string") return `"${chave}" é uma lista; edite-a como lista.`;
			return (no.flow ? trocasNaListaEmFluxo : trocasNaListaEmBloco)(no, yaml, valor);
		}
		if (!simples(no, yaml)) return NAO_E_SIMPLES(chave);
		const atual = textoDoNo(no, yaml);
		const naoDa = `Não foi possível mudar só "${chave}" sem mexer no resto; edite-a pelo texto.`;
		const troca = (escrito) => trocaDoValor(no, yaml, escrito) ?? naoDa;
		const umaSo = (resultado) => typeof resultado === "string" ? resultado : [resultado];
		if (typeof valor === "string") return atual === valor ? [] : umaSo(troca(valor && escrever(valor, no.type, "bloco", no.value)));
		if (valor.length === 0) return atual === "" ? [] : umaSo(troca(""));
		if (valor.length === 1 && valor[0] === atual) return [];
		const [inicio, fim] = no.range;
		if (no.value === null && inicio === fim) {
			const recuo = " ".repeat(coluna(yaml, par.key.range[0])) + escrita.recuoDasListas;
			const linhas = valor.map((item) => `${escrita.final}${recuo}- ${escrever(item, void 0)}`).join("");
			const posicao = fimDaLinha(yaml, inicio);
			return [{
				inicio: posicao,
				fim: posicao,
				texto: linhas
			}];
		}
		const estilo = no.type === "PLAIN" ? void 0 : no.type;
		return [{
			inicio,
			fim,
			texto: `[${valor.map((item) => escrever(item, estilo, "fluxo")).join(", ")}]`
		}];
	}
	/**
	* O valor em YAML como o YAML o lê (`{ lido }`), ou `null` quando ele não é um valor numa linha só,
	* sem comentário, âncora nem marca de tipo. O vazio é a chave vazia.
	*/
	function lerEmYaml(emYaml) {
		if (emYaml === "") return { lido: null };
		if (/[\r\n]/.test(emYaml)) return null;
		const prova = parseDocument(`k: ${emYaml}`, { prettyErrors: false });
		const raiz = prova.contents;
		if (prova.errors.length > 0 || !isMap(raiz) || raiz.items.length !== 1) return null;
		const no = raiz.items[0].value;
		if (!isNode(no) || !no.range || no.anchor || no.tag || no.range[0] !== 3 || no.range[1] !== 3 + emYaml.length) return null;
		return { lido: prova.toJS()?.k ?? null };
	}
	/**
	* As trocas para o par passar a valer o valor escrito em YAML: no lugar do valor numa linha (o
	* comentário da linha fica), depois dos dois-pontos da chave vazia, ou no lugar da lista em bloco
	* inteira, que vira uma linha só. Mapa, texto de várias linhas ou âncora: o motivo de não dar.
	*/
	function trocasDoEmYaml(par, chave, emYaml, yaml) {
		const no = par.value;
		const naoDa = `Não foi possível mudar só "${chave}" sem mexer no resto; edite-a pelo texto.`;
		if (simples(no, yaml)) {
			if (yaml.slice(no.range[0], no.range[1]) === emYaml) return [];
			const troca = trocaDoValor(no, yaml, emYaml);
			return troca ? [troca] : naoDa;
		}
		if (!isNode(no) || !no.range || no.anchor || no.tag || !(isSeq(no) || isMap(no))) return NAO_E_SIMPLES(chave);
		const [inicio, fim] = no.range;
		if (no.flow) {
			if (/[\r\n]/.test(yaml.slice(inicio, fim))) return NAO_E_SIMPLES(chave);
			if (yaml.slice(inicio, fim) === emYaml) return [];
			if (emYaml !== "") return [{
				inicio,
				fim,
				texto: emYaml
			}];
		} else if (!isSeq(no)) return NAO_E_SIMPLES(chave);
		const indicador = indicadorAntes(yaml, inicio, true);
		if (indicador < 0) return naoDa;
		const ate = yaml[fim - 1] === "\n" ? fim - (yaml[fim - 2] === "\r" ? 2 : 1) : fim;
		return [{
			inicio: indicador + 1,
			fim: ate,
			texto: emYaml && ` ${emYaml}`
		}];
	}
	/**
	* A troca que tira o par, com as linhas dele: da linha da chave até a linha depois do valor (a lista
	* em bloco inteira, o comentário da linha). A chave que não começa a linha: o motivo de não dar.
	*/
	function trocaQueTira(par, chave, yaml) {
		const nome = par.key;
		if (!isScalar(nome) || !nome.range) return NAO_E_SIMPLES(chave);
		const inicio = inicioDaLinha(yaml, nome.range[0]);
		if (yaml.slice(inicio, nome.range[0]).trim()) return `Não foi possível tirar só "${chave}" sem mexer no resto; edite-a pelo texto.`;
		return {
			inicio,
			fim: depoisDoPar(par, yaml),
			texto: ""
		};
	}
	/**
	* Onde começa a linha depois do par: depois do valor dele — a lista em bloco até o último item, a
	* linha com o comentário — ou da chave, sem valor.
	*/
	function depoisDoPar(par, yaml) {
		const fim = (isNode(par.value) && par.value.range ? par.value : par.key)?.range?.[1] ?? yaml.length;
		return yaml[fim - 1] === "\n" ? fim : proximaLinha(yaml, fim);
	}
	/** As linhas de uma chave nova, como nos templates do dono: `chave: valor` ou `chave:` + `  - item`. */
	function linhasDaChaveNova(chave, valor, escrita) {
		const { final, recuoDasChaves, recuoDasListas } = escrita;
		const nome = escrever(chave, void 0);
		if (ehEmYaml(valor)) return `${recuoDasChaves}${nome}: ${valor.emYaml}${final}`;
		if (typeof valor === "string") return `${recuoDasChaves}${nome}: ${escrever(valor, void 0)}${final}`;
		return `${recuoDasChaves}${nome}:${final}${valor.map((item) => `${recuoDasChaves}${recuoDasListas}- ${escrever(item, void 0)}${final}`).join("")}`;
	}
	/**
	* O YAML com as trocas, numa passada só, na ordem do texto. No mesmo ponto, as inserções entram na
	* ordem em que foram pedidas e antes de um trecho que sai. Trocas sobrepostas: `null`.
	*/
	function aplicar(yaml, trocas) {
		const ordenadas = trocas.map((troca, ordem) => ({
			...troca,
			ordem
		})).sort((a, b) => a.inicio - b.inicio || Number(a.fim > a.inicio) - Number(b.fim > b.inicio) || a.ordem - b.ordem);
		let resultado = "";
		let cursor = 0;
		for (const troca of ordenadas) {
			if (troca.inicio < cursor) return null;
			resultado += yaml.slice(cursor, troca.inicio) + troca.texto;
			cursor = troca.fim;
		}
		return resultado + yaml.slice(cursor);
	}
	const iguais = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
	/**
	* A conferência de toda edição: relido, o frontmatter tem as mesmas chaves na mesma ordem (menos as
	* que saíram, mais as novas, cada uma uma vez, onde entraram), os mesmos valores nas que não foram
	* pedidas e o valor pedido nas que foram.
	*/
	function conferir(antes, texto, pedidos) {
		const analise = analisar(texto);
		if (analise.tipo !== "com-frontmatter") return false;
		const depois = analise.frontmatter;
		const chavesDepois = depois.pares.map(chaveDoPar);
		const chavesAntes = antes.pares.map(chaveDoPar).filter((chave) => chave === null || pedidos.get(chave) !== null);
		const nova = (chave) => chave !== null && pedidos.has(chave) && !chavesAntes.includes(chave);
		const novas = chavesDepois.filter(nova);
		const semAsNovas = chavesDepois.filter((chave) => !nova(chave));
		if (new Set(novas).size !== novas.length || semAsNovas.length !== chavesAntes.length) return false;
		if (!chavesAntes.every((chave, i) => chave === semAsNovas[i])) return false;
		const semAsPedidas = (propriedades) => JSON.stringify(Object.entries(propriedades).filter(([chave]) => !pedidos.has(chave)));
		if (semAsPedidas(antes.propriedades) !== semAsPedidas(depois.propriedades)) return false;
		return [...pedidos].every(([chave, valor]) => {
			const par = depois.pares.find((p) => chaveDoPar(p) === chave);
			if (valor === null) return !par;
			if (ehEmYaml(valor)) return !!par && JSON.stringify(depois.propriedades[chave] ?? null) === JSON.stringify(lerEmYaml(valor.emYaml)?.lido ?? null);
			const lida = par ? propriedadeSimples(par, depois.yaml) : null;
			if (typeof valor === "string") return valor === "" ? !lida || lida.forma !== "outra" && lida.valor.length === 0 : lida?.forma === "texto" && lida.valor === valor;
			if (lida?.forma === "lista") return iguais(lida.valor, valor);
			return valor.length === 0 && (!lida || lida.forma === "texto" && lida.valor === "");
		});
	}
	/**
	* O texto da nota com as propriedades alteradas — só o trecho de cada valor alterado muda.
	* As alterações valem na ordem; duas na mesma chave: vale a última.
	*/
	function editarPropriedades(texto, alteracoes) {
		const analise = analisar(texto);
		if (analise.tipo === "recusado") return analise;
		if (analise.tipo === "sem-frontmatter") {
			const bom = bomDe(texto);
			const final = crlfSeHouver(texto);
			const comFrontmatter = `${bom}---${final}---${final}${texto.slice(bom.length)}`;
			const resultado = editarPropriedades(comFrontmatter, alteracoes);
			return resultado.tipo === "editado" && resultado.texto === comFrontmatter ? {
				tipo: "editado",
				texto
			} : resultado;
		}
		const frontmatter = analise.frontmatter;
		const { inicio, yaml, pares, propriedades } = frontmatter;
		const escrita = escritaDo(frontmatter, texto);
		const pedidos = /* @__PURE__ */ new Map();
		for (const alteracao of alteracoes) {
			const existente = "campo" in alteracao ? chaveDaPropriedade(propriedades, VARIANTES[alteracao.campo]) : alteracao.chave;
			const par = pares.find((p) => chaveDoPar(p) === existente);
			const chave = par ? existente : "campo" in alteracao ? VARIANTES[alteracao.campo][0] : alteracao.chave.trim();
			if (!chave) return {
				tipo: "recusado",
				motivo: "A propriedade precisa de um nome."
			};
			if (ehEmYaml(alteracao.valor) && lerEmYaml(alteracao.valor.emYaml) === null) return {
				tipo: "recusado",
				motivo: `O valor de "${chave}" precisa ser um valor de YAML numa linha só, sem comentário.`
			};
			pedidos.delete(chave);
			pedidos.set(chave, {
				par,
				valor: alteracao.valor,
				depoisDe: alteracao.depoisDe
			});
		}
		const trocas = [];
		/** As chaves novas por onde entram: o fim do frontmatter ou logo depois da chave de `depoisDe`. */
		const novas = /* @__PURE__ */ new Map();
		for (const [chave, { par, valor, depoisDe }] of pedidos) {
			if (!par) {
				if (valor === null || naoPoeNada(valor)) continue;
				const ancora = depoisDe === void 0 ? void 0 : pares.find((p) => chaveDoPar(p) === depoisDe);
				const onde = ancora ? depoisDoPar(ancora, yaml) : yaml.length;
				novas.set(onde, (novas.get(onde) ?? "") + linhasDaChaveNova(chave, valor, escrita));
				continue;
			}
			const doPar = valor === null ? trocaQueTira(par, chave, yaml) : ehEmYaml(valor) ? trocasDoEmYaml(par, chave, valor.emYaml, yaml) : trocasDoPar(par, chave, valor, escrita);
			if (typeof doPar === "string") return {
				tipo: "recusado",
				motivo: doPar
			};
			trocas.push(...Array.isArray(doPar) ? doPar : [doPar]);
		}
		for (const [onde, linhas] of novas) trocas.push({
			inicio: onde,
			fim: onde,
			texto: (onde === yaml.length && yaml && !yaml.endsWith("\n") ? escrita.final : "") + linhas
		});
		if (trocas.length === 0) return {
			tipo: "editado",
			texto
		};
		const novoYaml = aplicar(yaml, trocas);
		const editado = novoYaml === null ? null : texto.slice(0, inicio) + novoYaml + texto.slice(inicio + yaml.length);
		const conferidos = new Map([...pedidos].filter(([, { par, valor }]) => par || !naoPoeNada(valor)).map(([chave, { valor }]) => [chave, valor]));
		if (editado === null || !conferir(frontmatter, editado, conferidos)) return {
			tipo: "recusado",
			motivo: "O EON não conseguiu mudar só essa propriedade sem mexer no resto do YAML; edite-a pelo texto."
		};
		return {
			tipo: "editado",
			texto: editado
		};
	}
	//#endregion
	//#region src/templates/templates.ts
	/** `{{date}}`, `{{time}}` e `{{title}}`, com ou sem formato (`{{date:DD/MM/YYYY}}`), como no Obsidian. */
	const CAMPO = /\{\{\s*(date|time|title)\s*(?::([^}]*))?\}\}/gi;
	/** O formato dos templates do Obsidian (o do Moment), nos símbolos mais comuns. */
	function formatar(formato, data, agora) {
		const [ano, mes, dia] = data.split("-");
		const partes = {
			YYYY: ano,
			MM: mes,
			DD: dia,
			HH: doisDigitos(agora.getHours()),
			mm: doisDigitos(agora.getMinutes()),
			ss: doisDigitos(agora.getSeconds())
		};
		return formato.replace(/YYYY|MM|DD|HH|mm|ss/g, (simbolo) => partes[simbolo]);
	}
	/** As chaves de criação que o EON preenche, com as variantes do vault do dono. */
	const CHAVES_DE_CRIACAO = ["created", "criado"];
	/** O template usa comandos do Templater, que o EON não executa. */
	const usaTemplater = (texto) => texto.includes("<%");
	/**
	* O texto da nota feita do template: os campos trocados e as datas de criação e de atualização que o
	* template tem (vazias ou não) preenchidas com `campos.data`. O resto fica como está, com o BOM e os
	* finais de linha do template. Recusa o template com Templater ou com os metadados inválidos.
	*/
	function preencherTemplate(template, campos) {
		const recusado = (motivo) => ({
			tipo: "recusado",
			motivo
		});
		if (usaTemplater(template.texto)) return recusado(`O template "${template.caminho}" usa comandos do Templater (<% … %>), que o EON não executa: nada foi criado. Crie esta nota pelo Obsidian ou use um template sem esses comandos.`);
		const texto = template.texto.replace(CAMPO, (_, campo, formato) => {
			const qual = campo.toLowerCase();
			if (qual === "title") return campos.titulo;
			return formatar(formato?.trim() || (qual === "date" ? "YYYY-MM-DD" : "HH:mm"), campos.data, campos.agora);
		});
		const lidas = lerPropriedades(texto);
		if (lidas.tipo === "recusado") return recusado(`Os metadados do template "${template.caminho}" têm um problema: nada foi criado. ${lidas.motivo}`);
		const alteracoes = lidas.propriedades.filter((lida) => lida.forma === "texto" && CHAVES_DE_CRIACAO.includes(comparavel(lida.chave))).map((lida) => ({
			chave: lida.chave,
			valor: campos.data
		}));
		if (lidas.campos.updated?.forma === "texto") alteracoes.push({
			campo: "updated",
			valor: campos.data
		});
		if (alteracoes.length === 0) return {
			tipo: "pronto",
			texto
		};
		const editado = editarPropriedades(texto, alteracoes);
		if (editado.tipo === "recusado") return recusado(`O EON não conseguiu preencher as datas do template "${template.caminho}": nada foi criado. ${editado.motivo}`);
		return {
			tipo: "pronto",
			texto: editado.texto
		};
	}
	/** A pasta relativa sem as barras das pontas; `null` se vazia, oculta, com `..` ou que não é texto. */
	function pastaValida$1(valor) {
		if (typeof valor !== "string") return null;
		const partes = valor.trim().replace(/^\/+|\/+$/g, "").split("/").map((parte) => parte.trim());
		return partes.every((parte) => parte !== "" && !parte.startsWith(".") && !parte.includes("\\")) ? partes.join("/") : null;
	}
	/** A pasta do modelo da diária, quando ele não está na raiz (a raiz inteira não é pasta de templates). */
	function pastaDoModelo(modeloDaDiaria) {
		const pasta = modeloDaDiaria === null ? "" : pastaDe(modeloDaDiaria);
		return pasta ? {
			pasta,
			origem: "diaria",
			avisos: []
		} : {
			pasta: null,
			origem: null,
			avisos: []
		};
	}
	/**
	* A pasta dos templates, da chave `templates` das preferências do vault; sem ela (ou com ela inválida,
	* e o aviso diz por quê), a pasta do modelo da diária (`modeloDaDiaria`, o caminho dele).
	*/
	function lerPastaDosTemplates(chaves, modeloDaDiaria) {
		const nomeDaChave = Object.keys(chaves).find((nome) => comparavel(nome) === "templates");
		const doModelo = pastaDoModelo(modeloDaDiaria);
		if (nomeDaChave === void 0) return doModelo;
		const pasta = pastaValida$1(chaves[nomeDaChave]);
		if (pasta !== null) return {
			pasta,
			origem: "chave",
			avisos: []
		};
		const vale = doModelo.pasta === null ? "a nota nova sai só em branco" : `vale a pasta do modelo da diária, ${doModelo.pasta}`;
		return {
			...doModelo,
			avisos: [`"templates" em ${CAMINHO_DA_CONFIGURACAO} precisa ser uma pasta visível do vault, como "3. Resources/Templates"; ${vale}.`]
		};
	}
	/** A nota é um template: está na pasta dos templates ou é o modelo da diária. */
	function ehTemplate(caminho, onde) {
		const { pastaDosTemplates: pasta, modelo } = onde;
		return !!pasta && dentroDaPasta(caminho, pasta) || modelo !== null && paraComparar(caminho) === paraComparar(modelo);
	}
	const SEM_OS_TEMPLATES = /* @__PURE__ */ new WeakMap();
	/**
	* As notas do dono: as do vault sem os templates, cujas tarefas, prazos, rotinas e status informado não
	* são dele (não são diárias, não entram na agenda, na Atenção, nas Rotinas, no Agora nem na Linha do
	* tempo). É a regra única por onde as notas entram nessas contas. Sem template entre elas, devolve a mesma lista (o mesmo objeto):
	* os índices guardados por lista, como o das diárias, continuam valendo.
	*/
	function semOsTemplates(notas, onde) {
		if (!onde.pastaDosTemplates && onde.modelo === null) return notas;
		const chave = `${onde.pastaDosTemplates ?? ""}\n${onde.modelo ?? ""}`;
		let porOnde = SEM_OS_TEMPLATES.get(notas);
		if (!porOnde) SEM_OS_TEMPLATES.set(notas, porOnde = /* @__PURE__ */ new Map());
		let doDono = porOnde.get(chave);
		if (!doDono) {
			const fora = notas.filter((nota) => !ehTemplate(nota.caminho, onde));
			doDono = fora.length === notas.length ? notas : fora;
			porOnde.set(chave, doDono);
		}
		return doDono;
	}
	//#endregion
	//#region src/diarias/diarias.ts
	/** O padrão do EON: a diária mora no Inbox (comum/pastas.ts), com o nome do vault do dono e sem modelo. */
	const DIARIA_PADRAO = {
		pasta: PASTAS_PADRAO.inbox,
		nome: "AAAA.MM.DD",
		modelo: null,
		pastaDosTemplates: null
	};
	const ONDE = `"diaria" em ${CAMINHO_DA_CONFIGURACAO}`;
	const NADA_CRIADO = "Nenhuma diária é criada até a correção.";
	const PROIBIDOS = /[\\/:*?"<>|#^[\]]/;
	/** Pasta relativa sem as barras das pontas; `null` se alguma parte é oculta ou tem caractere proibido. */
	function pastaValida(pasta) {
		const limpa = pasta.trim().replace(/^\/+|\/+$/g, "");
		if (!limpa) return "";
		const partes = limpa.split("/").map((parte) => parte.trim());
		return partes.every((parte) => parte && !parte.startsWith(".") && !PROIBIDOS.test(parte)) ? partes.join("/") : null;
	}
	const TOKENS = [
		"AAAA",
		"MM",
		"DD"
	];
	function problemaNoNome$1(nome) {
		if (TOKENS.filter((token) => nome.split(token).length !== 2).length > 0) return `precisa ter AAAA, MM e DD uma vez cada (ex.: AAAA.MM.DD)`;
		if (PROIBIDOS.test(nome)) return "não pode ter estes caracteres: \\ / : * ? \" < > | # ^ [ ]";
		if (nome.startsWith(".") || nome.endsWith(".")) return "não pode começar nem terminar com ponto";
		return null;
	}
	/**
	* A configuração da diária, da chave `diaria` das preferências do vault. Sem a pasta nela, a diária
	* mora no Inbox, o da chave `pastas` quando o dono o trocou (a pasta do Inbox se lê de um lugar só).
	* A pasta dos templates vem da chave `templates`, ou da pasta do modelo (templates/templates.ts).
	*/
	function lerConfiguracaoDaDiaria(chaves) {
		const lida = lerDiaria(chaves);
		return {
			...lida,
			configuracao: {
				...lida.configuracao,
				pastaDosTemplates: lerPastaDosTemplates(chaves, lida.configuracao.modelo).pasta
			}
		};
	}
	function lerDiaria(chaves) {
		const valor = propriedade(chaves, ["diaria"]);
		const padrao = {
			...DIARIA_PADRAO,
			pasta: lerPastas(chaves).pastas.inbox
		};
		if (valor === void 0) return {
			configuracao: padrao,
			padrao: true,
			avisos: [],
			podeCriar: true
		};
		if (valor === null || typeof valor !== "object" || Array.isArray(valor)) return {
			configuracao: DIARIA_PADRAO,
			padrao: false,
			avisos: [`${ONDE} não está no formato combinado (pasta, nome e modelo, um por linha). ${NADA_CRIADO}`],
			podeCriar: false
		};
		const mapa = valor;
		const configuracao = { ...padrao };
		const avisos = [];
		const pasta = propriedade(mapa, ["pasta"]);
		if (pasta !== void 0) {
			const valida = typeof pasta === "string" ? pastaValida(pasta) : null;
			if (valida === null) avisos.push(`A pasta da ${ONDE} não serve: precisa ser um caminho de pastas visíveis do vault. ${NADA_CRIADO}`);
			else configuracao.pasta = valida;
		}
		const nome = propriedade(mapa, ["nome"]);
		if (nome !== void 0) {
			const texto = textoSimples(nome);
			const problema = texto === null ? "precisa ser um texto, como AAAA.MM.DD" : problemaNoNome$1(texto);
			if (problema) avisos.push(`O nome da ${ONDE} ${problema}. ${NADA_CRIADO}`);
			else configuracao.nome = texto;
		}
		const modelo = propriedade(mapa, ["modelo"]);
		if (modelo !== void 0) {
			const caminho = typeof modelo === "string" ? modelo.trim().replace(/^\/+|\/+$/g, "") : "";
			if (!caminho) avisos.push(`O modelo da ${ONDE} precisa ser o caminho de uma nota do vault. ${NADA_CRIADO}`);
			else configuracao.modelo = /\.md$/i.test(caminho) ? caminho : `${caminho}.md`;
		}
		return {
			configuracao,
			padrao: false,
			avisos,
			podeCriar: avisos.length === 0
		};
	}
	/**
	* A configuração da diária pelo estado das preferências do vault. Com o `.eon/config.md` inválido ou
	* ilegível, o padrão não entra no lugar da configuração do dono: nada é criado até a correção. Antes
	* da primeira leitura, também não (ainda sem aviso).
	*/
	function diariaDasPreferencias(estado) {
		if (!estado.lidas) return {
			configuracao: DIARIA_PADRAO,
			padrao: false,
			avisos: [],
			podeCriar: false
		};
		if (estado.aviso) return {
			configuracao: DIARIA_PADRAO,
			padrao: false,
			avisos: [`${estado.aviso} ${NADA_CRIADO}`],
			podeCriar: false
		};
		return lerConfiguracaoDaDiaria(estado.chaves);
	}
	/** O nome da diária da data, no formato dado: `nomeDaDiaria('AAAA.MM.DD', '2026-10-17')` → `2026.10.17`. */
	function nomeDaDiaria(formato, data) {
		const [ano, mes, dia] = data.split("-");
		return formato.replace("AAAA", ano).replace("MM", mes).replace("DD", dia);
	}
	/** A data do ano, do mês e do dia escritos, se ela existe no calendário. */
	function dataDoDia(ano, mes, dia) {
		const data = `${ano}-${mes}-${dia}`;
		return dataValida(data) ? data : null;
	}
	const escapar = (texto) => texto.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
	/**
	* Lê a data de um nome no formato dado; `null` quando o nome não está no formato. Nome e formato são
	* comparados em NFC: o nome gravado pelo macOS (NFD, "a" seguido do acento) é o mesmo nome.
	*/
	function leitorDeNomes(formato) {
		const ordem = [];
		const padrao = formato.normalize("NFC").split(/(AAAA|MM|DD)/).map((parte) => {
			if (parte === "AAAA" || parte === "MM" || parte === "DD") {
				ordem.push(parte);
				return parte === "AAAA" ? "(\\d{4})" : "(\\d{2})";
			}
			return escapar(parte);
		}).join("");
		const expressao = new RegExp(`^${padrao}$`);
		return (nome) => {
			const achado = expressao.exec(nome.normalize("NFC"));
			if (!achado) return null;
			const partes = Object.fromEntries(ordem.map((token, i) => [token, achado[i + 1]]));
			return dataDoDia(partes.AAAA, partes.MM, partes.DD);
		};
	}
	/** A data escrita numa propriedade: `2026-10-17` (com hora ou não), `2026.10.17` ou `17/10/2026`. */
	function dataEscrita(valor) {
		const texto = textoSimples(valor);
		if (texto === null) return null;
		const anoPrimeiro = /^(\d{4})[-./](\d{2})[-./](\d{2})(?:$|[T ])/.exec(texto);
		if (anoPrimeiro) return dataDoDia(anoPrimeiro[1], anoPrimeiro[2], anoPrimeiro[3]);
		const diaPrimeiro = /^(\d{2})[-./](\d{2})[-./](\d{4})(?:$|[T ])/.exec(texto);
		if (diaPrimeiro) return dataDoDia(diaPrimeiro[3], diaPrimeiro[2], diaPrimeiro[1]);
		return null;
	}
	/** As chaves da data de criação, com as variantes do vault do dono. */
	const CHAVES_DA_DATA = [
		"created",
		"criado",
		"data",
		"date"
	];
	const dataCurta = (data) => data.split("-").reverse().join("/");
	function escolher(candidatas, data, pasta) {
		const emOrdem = [...candidatas].sort((a, b) => emOrdemDeCaminho(a.caminho, b.caminho));
		if (emOrdem.length === 1) return {
			nota: emOrdem[0],
			aviso: null
		};
		const naPasta = emOrdem.filter((nota) => pastaDe(nota.caminho) === pasta);
		const escolhida = naPasta[0] ?? emOrdem[0];
		const lista = emOrdem.map((nota) => `"${nota.caminho}"`).join(", ");
		const qual = naPasta.length > 0 ? `O EON abriu a da pasta configurada (${pasta || "raiz do vault"}).` : `Como nenhuma está na pasta configurada (${pasta || "raiz do vault"}), o EON abriu a primeira pelo caminho.`;
		return {
			nota: escolhida,
			aviso: `Há ${emOrdem.length} diárias de ${dataCurta(data)}: ${lista}. ${qual}`
		};
	}
	/** A configuração da diária numa chave, para guardar o que se calcula por configuração (os índices, as listas). */
	const chaveDaDiaria = (configuracao) => `${configuracao.pasta}\n${configuracao.nome}\n${configuracao.pastaDosTemplates ?? ""}\n${configuracao.modelo ?? ""}`;
	/** As diárias do vault por data, para o calendário e para abrir a diária de um dia. */
	function indexarDiarias(notas, configuracao) {
		const chave = chaveDaDiaria(configuracao);
		let porConfiguracao = INDICES.get(notas);
		if (!porConfiguracao) INDICES.set(notas, porConfiguracao = /* @__PURE__ */ new Map());
		let indice = porConfiguracao.get(chave);
		if (!indice) porConfiguracao.set(chave, indice = indexar(semOsTemplates(notas, configuracao), configuracao));
		return indice;
	}
	const INDICES = /* @__PURE__ */ new WeakMap();
	function indexar(notas, configuracao) {
		const dataDoNome = leitorDeNomes(configuracao.nome);
		const peloNome = /* @__PURE__ */ new Map();
		const peloTipo = /* @__PURE__ */ new Map();
		const juntar = (mapa, data, nota) => mapa.set(data, [...mapa.get(data) ?? [], nota]);
		for (const nota of notas) {
			const doNome = dataDoNome(nota.nome);
			if (doNome) juntar(peloNome, doNome, nota);
			if (nota.tipo !== "diaria") continue;
			const chave = Object.keys(nota.propriedades).find((nome) => CHAVES_DA_DATA.includes(comparavel(nome)));
			const doTipo = chave === void 0 ? null : dataEscrita(nota.propriedades[chave]);
			if (doTipo) juntar(peloTipo, doTipo, nota);
		}
		const de = (data) => {
			const candidatas = peloNome.get(data) ?? peloTipo.get(data);
			return candidatas ? escolher(candidatas, data, configuracao.pasta) : null;
		};
		let todas = null;
		const lista = () => todas ??= [.../* @__PURE__ */ new Set([...peloNome.keys(), ...peloTipo.keys()])].sort().map((data) => ({
			data,
			nota: de(data).nota
		}));
		let porCaminho = null;
		return {
			de,
			todas: () => [...lista()],
			dataDe: (caminho) => (porCaminho ??= new Map(lista().map(({ data, nota }) => [nota.caminho, data]))).get(caminho) ?? null
		};
	}
	//#endregion
	//#region src/filtros/areas.ts
	const ehPastaDeAreas = (pasta) => comparavel(semNumero(pasta)) === "areas";
	/** A área pela pasta (regra 2): a subpasta da pasta de áreas, ou a nota solta nela; `null` fora dela. */
	function areaPelaPasta(caminho) {
		const partes = caminho.split("/");
		if (partes.length < 2 || !ehPastaDeAreas(partes[0])) return null;
		return partes.length === 2 ? semMd(caminho) : `${partes[0]}/${partes[1]}`;
	}
	/** A pasta do projeto onde a nota está (`1. Projects/Reforma da casa`), dentro de Projects ou do arquivo. */
	function pastaDoProjeto(caminho) {
		const partes = caminho.split("/");
		if (partes.length < 3) return null;
		return ehPastaDeProjetos(partes[0]) || naPastaDeArquivo(caminho) ? `${partes[0]}/${partes[1]}` : null;
	}
	/**
	* As áreas, guardadas pelas notas e pelas conexões: o filtro, os projetos, a linha do tempo e os focos do
	* agente leem a mesma conta (as notas mudam inteiras a cada mudança no vault).
	*/
	function areasDoVault(notas, conexoes) {
		let porConexoes = GUARDADAS.get(notas);
		if (!porConexoes) GUARDADAS.set(notas, porConexoes = /* @__PURE__ */ new WeakMap());
		let mapa = porConexoes.get(conexoes);
		if (!mapa) porConexoes.set(conexoes, mapa = contarAsAreas(notas, conexoes));
		return mapa;
	}
	const GUARDADAS = /* @__PURE__ */ new WeakMap();
	function contarAsAreas(notas, conexoes) {
		const porCaminho = new Map(notas.map((nota) => [nota.caminho, nota]));
		/** A área para onde a conexão `area` da nota leva (regra 1); `null` sem ela (ou para uma fantasma). */
		function areaDeclarada(nota) {
			for (const conexao of conexoes.saidasDe(nota.caminho)) {
				if (conexao.propriedade === null || comparavel(conexao.propriedade) !== "area") continue;
				if (conexao.destino.tipo !== "nota") continue;
				const destino = porCaminho.get(conexao.destino.caminho);
				if (destino) return areaPelaPasta(destino.caminho) ?? semMd(destino.caminho);
			}
			return null;
		}
		const projetosPorPasta = /* @__PURE__ */ new Map();
		for (const nota of notas) {
			const pasta = pastaDoProjeto(nota.caminho);
			if (nota.tipo !== "projeto" || pasta === null || pastaDe(nota.caminho) !== pasta) continue;
			projetosPorPasta.set(pasta, [...projetosPorPasta.get(pasta) ?? [], nota]);
		}
		const areaDoProjeto = /* @__PURE__ */ new Map();
		for (const [pasta, projetos] of projetosPorPasta) {
			const nome = comparavel(pasta.slice(pasta.indexOf("/") + 1));
			const projeto = projetos.find((p) => comparavel(p.nome) === nome) ?? (projetos.length === 1 ? projetos[0] : null);
			areaDoProjeto.set(pasta, projeto ? areaDeclarada(projeto) : null);
		}
		/** A área da nota, pela primeira regra que se aplica (no alto do arquivo). */
		function areaDe(nota) {
			const declarada = areaDeclarada(nota);
			if (declarada !== null) return declarada;
			const pelaPasta = areaPelaPasta(nota.caminho);
			if (pelaPasta !== null) return pelaPasta;
			const pasta = pastaDoProjeto(nota.caminho);
			const doProjeto = pasta === null ? null : areaDoProjeto.get(pasta) ?? null;
			if (doProjeto !== null) return doProjeto;
			return nota.tipo === "area" ? semMd(nota.caminho) : null;
		}
		const daNota = /* @__PURE__ */ new Map();
		for (const nota of notas) {
			const area = areaDe(nota);
			if (area !== null) daNota.set(nota.caminho, area);
		}
		const membros = /* @__PURE__ */ new Map();
		for (const [caminho, area] of daNota) membros.set(area, [...membros.get(area) ?? [], porCaminho.get(caminho)]);
		const areas = [...membros].map(([chave, notasDaArea]) => {
			const nomeDaPasta = chave.slice(chave.lastIndexOf("/") + 1);
			const daArea = notasDaArea.filter((n) => n.tipo === "area" && pastaDe(n.caminho) === chave);
			const nota = porCaminho.get(`${chave}.md`) ?? daArea.find((n) => comparavel(n.nome) === comparavel(nomeDaPasta)) ?? (daArea.length === 1 ? daArea[0] : null);
			return {
				chave,
				nome: nota?.titulo ?? nomeDaPasta,
				contexto: nota?.contexto?.valor ?? maisComum(notasDaArea),
				caminho: nota?.caminho ?? null
			};
		});
		const ORDEM = {
			profissional: 0,
			pessoal: 1
		};
		areas.sort((a, b) => (ORDEM[a.contexto ?? ""] ?? 2) - (ORDEM[b.contexto ?? ""] ?? 2) || ordemAlfabetica.compare(a.nome, b.nome));
		return {
			areas,
			areaDa: (caminho) => daNota.get(caminho) ?? null
		};
	}
	/** O contexto mais comum entre as notas; no empate, o profissional; `null` se nenhuma tem. */
	function maisComum(notas) {
		let profissional = 0;
		let pessoal = 0;
		for (const nota of notas) if (nota.contexto?.valor === "profissional") profissional++;
		else if (nota.contexto?.valor === "pessoal") pessoal++;
		if (profissional === 0 && pessoal === 0) return null;
		return pessoal > profissional ? "pessoal" : "profissional";
	}
	//#endregion
	//#region src/conexoes/conexoes.ts
	/** Um wikilink (`[[...]]`); o grupo 1 é o conteúdo. Nas propriedades, só ele vale como link. */
	const WIKILINK$1 = /\[\[([^[\]\n]*)\]\]/g;
	const LINK = /\[(?:[^[\]\n]|\[[^[\]\n]*\])*\]\(\s*(<[^>\n]*>|[^)\s]+)(?:\s+(?:"[^"\n]*"|'[^'\n]*'))?\s*\)|\[\[([^[\]\n]*)\]\]/g;
	/**
	* O conteúdo de um wikilink (o que está entre `[[` e `]]`) em alvo, `#título` ou `#^bloco` e
	* `|apelido`. Numa tabela, o apelido vem depois de `\|`.
	*/
	function partesDoWikilink(conteudo) {
		const barra = conteudo.indexOf("|");
		const antes = barra < 0 ? conteudo : conteudo.slice(0, barra).replace(/\\$/, "");
		const cerquilha = antes.indexOf("#");
		return {
			alvo: (cerquilha < 0 ? antes : antes.slice(0, cerquilha)).trim() || null,
			secao: cerquilha < 0 ? null : antes.slice(cerquilha + 1).trim() || null,
			apelido: barra < 0 ? null : conteudo.slice(barra + 1).trim() || null
		};
	}
	/** O alvo de um wikilink; sem alvo (`[[#Título]]`, um título da própria nota), não há conexão. */
	const alvoDoWikilink = (conteudo) => partesDoWikilink(conteudo).alvo;
	/** O alvo de um link Markdown, decodificado (`%20`) e sem âncora; links externos (`https:`, `mailto:`…) não têm. */
	function alvoDoLinkMarkdown(destino) {
		const escrito = destino.startsWith("<") ? destino.slice(1, -1) : destino;
		if (/^[a-z][a-z\d+.-]*:/i.test(escrito)) return null;
		const semAncora = escrito.split("#")[0];
		let alvo = semAncora;
		try {
			alvo = decodeURIComponent(semAncora);
		} catch {}
		return alvo.trim() || null;
	}
	/** Junta um caminho relativo (`./`, `../`; `/` é a raiz do vault) à pasta; `null` se ele sai da raiz do vault. */
	function juntar(pasta, relativo) {
		const partes = relativo.startsWith("/") ? [] : pasta.split("/").filter(Boolean);
		for (const parte of relativo.split("/")) if (parte === "..") {
			if (partes.length === 0) return null;
			partes.pop();
		} else if (parte !== "." && parte !== "") partes.push(parte);
		return partes.join("/");
	}
	/**
	* Entre arquivos com o mesmo nome, a escolha determinística: o que está na mesma pasta da nota de
	* origem; senão, o de caminho mais curto; no empate, o primeiro em ordem alfabética do caminho.
	*/
	function desempatar(candidatos, origem) {
		if (candidatos.length <= 1) return candidatos[0] ?? null;
		const pasta = pastaDe(origem);
		const naPasta = candidatos.find((candidato) => pastaDe(candidato.caminho) === pasta);
		if (naPasta) return naPasta;
		return [...candidatos].sort((a, b) => a.caminho.length - b.caminho.length || emOrdemDeCaminho(a.caminho, b.caminho))[0];
	}
	/** Agrupa os itens pela chave, mantendo a ordem. */
	function agrupar(itens, chaveDe) {
		const grupos = /* @__PURE__ */ new Map();
		for (const item of itens) {
			const k = chaveDe(item);
			const grupo = grupos.get(k);
			if (grupo) grupo.push(item);
			else grupos.set(k, [item]);
		}
		return grupos;
	}
	/**
	* A regra das conexões para um vault dado só pelos caminhos e aliases: é com ela que as conexões
	* resolvem os links e que a reescrita dos links (links-que-seguem.ts) confere o vault de depois de
	* uma nota mudar de caminho.
	*/
	function resolvedorDeLinks(vault) {
		const arquivos = [...vault.notas.map(({ caminho }) => ({
			tipo: "nota",
			caminho,
			comparavel: paraComparar(semMd(caminho))
		})), ...vault.anexos.map(({ caminho }) => ({
			tipo: "anexo",
			caminho,
			comparavel: paraComparar(caminho)
		}))];
		const porNome = agrupar(arquivos, (arquivo) => ultimaParte(arquivo.comparavel));
		const porCaminho = new Map(arquivos.map((arquivo) => [paraComparar(arquivo.caminho), arquivo]));
		const porAlias = agrupar(vault.notas.flatMap((nota) => nota.aliases.map((alias) => ({
			alias: paraComparar(alias.trim()),
			tipo: "nota",
			caminho: nota.caminho
		}))), ({ alias }) => alias);
		/** O arquivo no caminho escrito relativo à pasta da origem (`./`, `../`; `/` é a raiz do vault), ou `null`. */
		function naPasta(alvo, origem) {
			const relativo = juntar(pastaDe(origem), alvo);
			return relativo === null ? null : porCaminho.get(paraComparar(relativo)) ?? porCaminho.get(paraComparar(`${relativo}.md`)) ?? null;
		}
		/**
		* O arquivo a que um alvo de link chega. Relativo à pasta da origem, quando é um link Markdown ou
		* começa com `./`, `../` ou `/`; senão (ou se não houver arquivo ali), pelo nome — o das notas sem `.md`,
		* o dos anexos com a extensão — ou, com pasta, pelo fim do caminho; sem arquivo com esse nome, pelo
		* alias de uma nota. Uma nota vence um anexo de mesmo nome.
		*/
		function resolver(alvo, origem, markdown) {
			if (markdown || /^(\.\.?)?\//.test(alvo)) {
				const ali = naPasta(alvo, origem);
				if (ali) return ali;
			}
			const caminho = paraComparar(semMd(alvo.trim()));
			const candidatos = (porNome.get(ultimaParte(caminho)) ?? []).filter(({ comparavel }) => comparavel === caminho || comparavel.endsWith(`/${caminho}`));
			const notas = candidatos.filter(({ tipo }) => tipo === "nota");
			return desempatar(notas.length > 0 ? notas : candidatos, origem) ?? desempatar(porAlias.get(paraComparar(alvo.trim())) ?? [], origem);
		}
		/**
		* Para onde leva o alvo de um link: um arquivo do vault ou uma nota por criar (pelo nome escrito,
		* sem `.md`). Link Markdown sem `.md` que não chega a um arquivo do vault não leva a nada: é
		* endereço da web sem `https://` ou arquivo de fora do vault, não nota por criar.
		*/
		function alcancar(alvo, origem, markdown) {
			const arquivo = resolver(alvo, origem, markdown);
			if (arquivo) return arquivo;
			if (markdown && !/\.md$/i.test(alvo)) return null;
			return { fantasma: semMd(alvo.trim()) };
		}
		const notasComONome = (nome) => (porNome.get(paraComparar(nome)) ?? []).filter(({ tipo }) => tipo === "nota").map(({ caminho }) => caminho);
		return {
			alcancar,
			pelaPasta: (alvo, origem) => naPasta(alvo, origem)?.caminho ?? null,
			notasComONome
		};
	}
	function resolverConexoes(vault) {
		const { alcancar } = resolvedorDeLinks(vault);
		const fantasmas = /* @__PURE__ */ new Map();
		function fantasma(grafia, origem) {
			const k = paraComparar(grafia);
			let registro = fantasmas.get(k);
			if (!registro) {
				registro = {
					destino: {
						tipo: "fantasma",
						nome: grafia
					},
					grafias: /* @__PURE__ */ new Map(),
					citadaPor: /* @__PURE__ */ new Set()
				};
				fantasmas.set(k, registro);
			}
			registro.grafias.set(grafia, (registro.grafias.get(grafia) ?? 0) + 1);
			registro.citadaPor.add(origem);
			return registro.destino;
		}
		const saidas = /* @__PURE__ */ new Map();
		const backlinks = /* @__PURE__ */ new Map();
		for (const nota of vault.notas) {
			const daNota = [];
			const vistas = /* @__PURE__ */ new Set();
			const ligar = (alvo, propriedade, markdown = false) => {
				if (alvo === null) return;
				const alcance = alcancar(alvo, nota.caminho, markdown);
				if (alcance === null) return;
				const destino = "fantasma" in alcance ? fantasma(alcance.fantasma, nota.caminho) : {
					tipo: alcance.tipo,
					caminho: alcance.caminho
				};
				const repetida = `${propriedade ?? ""}\0${destino.tipo === "fantasma" ? `○${paraComparar(destino.nome)}` : destino.caminho}`;
				if (vistas.has(repetida)) return;
				vistas.add(repetida);
				const conexao = {
					origem: nota.caminho,
					destino,
					propriedade
				};
				daNota.push(conexao);
				if (destino.tipo === "fantasma") return;
				const chegam = backlinks.get(destino.caminho);
				if (chegam) chegam.push(conexao);
				else backlinks.set(destino.caminho, [conexao]);
			};
			for (const [propriedade, valor] of Object.entries(nota.propriedades)) for (const item of Array.isArray(valor) ? valor : [valor]) {
				if (typeof item !== "string") continue;
				for (const [, wikilink] of item.matchAll(WIKILINK$1)) ligar(alvoDoWikilink(wikilink), propriedade);
			}
			for (const [, destinoMarkdown, wikilink] of semCodigo(nota.texto).matchAll(LINK)) if (destinoMarkdown !== void 0) ligar(alvoDoLinkMarkdown(destinoMarkdown), null, true);
			else ligar(alvoDoWikilink(wikilink), null);
			saidas.set(nota.caminho, daNota);
		}
		for (const { destino, grafias } of fantasmas.values()) destino.nome = [...grafias].reduce((mais, grafia) => grafia[1] > mais[1] ? grafia : mais)[0];
		return {
			saidasDe: (caminho) => saidas.get(caminho) ?? [],
			backlinksDe: (caminho) => backlinks.get(caminho) ?? [],
			destinoDoLink(escrito, origem, markdown) {
				const alvo = markdown ? alvoDoLinkMarkdown(escrito) : escrito.trim() || null;
				const alcance = alvo === null ? null : alcancar(alvo, origem, markdown);
				if (alcance === null) return null;
				if (!("fantasma" in alcance)) return {
					tipo: alcance.tipo,
					caminho: alcance.caminho
				};
				return {
					tipo: "fantasma",
					nome: fantasmas.get(paraComparar(alcance.fantasma))?.destino.nome ?? alcance.fantasma
				};
			},
			fantasmas: [...fantasmas.values()].map(({ destino, citadaPor }) => ({
				nome: destino.nome,
				citadaPor: [...citadaPor].sort(emOrdemDeCaminho)
			})).sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"))
		};
	}
	//#endregion
	//#region src/comum/ceder-a-vez.ts
	/**
	* Espera uma volta do laço de eventos: um trabalho longo (ler ou indexar milhares de notas) cede a
	* vez entre um lote e outro, para a interface poder desenhar.
	*/
	const cederAVez = () => new Promise((voltar) => setTimeout(voltar, 0));
	//#endregion
	//#region src/comum/fonte-de-arquivos.ts
	/** A regra validada na Fase 0 (ADR-0007): o arquivo não mudou enquanto a data e o tamanho forem os mesmos. */
	const mesmaVersao = (a, b) => a.modificadoEm === b.modificadoEm && a.tamanho === b.tamanho;
	//#endregion
	//#region src/vault/abrir-vault.ts
	const LEITURAS_SIMULTANEAS = 16;
	const NOTAS_ENTRE_PAUSAS = 50;
	const oculto = (caminho) => ultimaParte(caminho).startsWith(".");
	async function lerConfiguracaoDa(fonte) {
		try {
			const lida = await fonte.ler(CAMINHO_DA_CONFIGURACAO);
			return lida ? lerConfiguracao(lida.texto) : CONFIGURACAO_VAZIA;
		} catch {
			return CONFIGURACAO_ILEGIVEL;
		}
	}
	/** Os arquivos do vault, sem os ocultos, em ordem de caminho. */
	async function listarArquivos(fonte) {
		return (await fonte.listar({ pularPasta: oculto })).filter((arquivo) => !oculto(arquivo.caminho)).sort((a, b) => emOrdemDeCaminho(a.caminho, b.caminho));
	}
	/** Lê e interpreta as notas dadas, na ordem dada; a que sumiu depois de listada fica de fora. */
	async function lerNotas(fonte, paraLer, configuracao, aoProgredir) {
		const total = paraLer.length;
		const lidasNaOrdem = new Array(total).fill(null);
		let proxima = 0;
		let lidas = 0;
		let desdeAPausa = 0;
		let pausa = null;
		aoProgredir({
			lidas,
			total
		});
		const leitor = async () => {
			for (;;) {
				while (pausa) await pausa;
				const indice = proxima++;
				if (indice >= total) return;
				const { caminho, versao } = paraLer[indice];
				try {
					const lido = await fonte.ler(caminho);
					if (lido) lidasNaOrdem[indice] = interpretarNota(caminho, lido, configuracao);
				} catch {
					lidasNaOrdem[indice] = notaIlegivel(caminho, versao, configuracao);
				}
				aoProgredir({
					lidas: ++lidas,
					total
				});
				if (++desdeAPausa >= NOTAS_ENTRE_PAUSAS && !pausa) {
					desdeAPausa = 0;
					pausa = cederAVez().then(() => void (pausa = null));
				}
			}
		};
		await Promise.all(Array.from({ length: Math.min(LEITURAS_SIMULTANEAS, total) }, leitor));
		return lidasNaOrdem.filter((nota) => nota !== null);
	}
	//#endregion
	//#region src/filtros/blocos.ts
	/**
	* As notas do vault que a linha da tarefa (escrita na nota `origem`) cita, na ordem do texto, fora as
	* ferramentas e as fantasmas: as notas de que a tarefa fala. O filtro de contexto passa a tarefa por
	* elas; a linha do tempo (ticket 17) põe a tarefa na faixa da primeira.
	*/
	function notasCitadasNaTarefa(original, origem, conexoes, notaDe) {
		const achadas = [];
		for (const [, destinoMarkdown, wikilink] of original.matchAll(LINK)) {
			const alvo = destinoMarkdown ?? partesDoWikilink(wikilink).alvo;
			const destino = alvo === null ? null : conexoes.destinoDoLink(alvo, origem, destinoMarkdown !== void 0);
			const nota = destino?.tipo === "nota" ? notaDe(destino.caminho) : void 0;
			if (nota && !ehFerramenta(nota.tipo)) achadas.push(nota);
		}
		return achadas;
	}
	//#endregion
	//#region src/tarefas/tarefas.ts
	const TAREFA = /^((?:[ \t]*>)*[ \t]*(?:[-*+]|\d{1,9}[.)])[ \t]+\[)([ xX])\](?:[ \t]+(.*))?$/;
	const DATA_DO_TASKS = /[ \t]*📅[ \t]*(\d{4}-\d{2}-\d{2})(?!\d)/u;
	const WIKILINK = /!?\[\[([^\]|]*)(?:\|([^\]]*))?\]\]/g;
	const LINK_MARKDOWN = /!?\[([^\]]*)\]\([^)]*\)/g;
	const ENFASE = /\*\*|__|==|`/g;
	/** O link pelo texto que mostra: o apelido; sem ele, a nota (sem a seção), ou a seção da própria nota. */
	const textoDoLink = (_, alvo, apelido) => apelido?.trim() || (alvo.startsWith("#") ? alvo.slice(1) : alvo.split("#")[0]).trim();
	/** Os intervalos sem o trecho `[de, ate)` e sem os espaços das pontas de cada pedaço que sobra. */
	function semOTrecho(texto, intervalos, [de, ate]) {
		return intervalos.flatMap(([inicio, fim]) => [[inicio, Math.min(fim, de)], [Math.max(inicio, ate), fim]].flatMap(([a, b]) => {
			while (a < b && /\s/.test(texto[a])) a++;
			while (b > a && /\s/.test(texto[b - 1])) b--;
			return b > a ? [[a, b]] : [];
		}));
	}
	/**
	* O texto e a data do que vem depois da caixa (`bruto`), com os valores das credenciais (`ocultos`,
	* posições no `bruto`) trocados pela máscara. A data não é segredo: fica fora da máscara, para sair
	* do texto como sempre.
	*/
	function lerTexto(bruto, ocultos) {
		const marca = DATA_DO_TASKS.exec(bruto);
		const data = marca && dataValida(marca[1]) ? marca[1] : null;
		const mascarado = trocarPelaMascara(bruto, marca && data ? semOTrecho(bruto, ocultos, [marca.index, marca.index + marca[0].length]) : ocultos);
		return {
			texto: (data ? mascarado.replace(DATA_DO_TASKS, "") : mascarado).replace(WIKILINK, textoDoLink).replace(LINK_MARKDOWN, "$1").replace(ENFASE, "").replace(/[ \t]{2,}/g, " ").trim(),
			data,
			mascarado
		};
	}
	/** A tarefa escrita na linha `indice`, se a linha é uma (fora de bloco de código, quem chama confere). */
	function tarefaDaLinha(linhas, indice) {
		const linha = linhas[indice];
		const partes = TAREFA.exec(linha);
		const resto = partes?.[3];
		const bruto = resto?.trim();
		if (!partes || !resto || !bruto) return null;
		const inicio = linha.length - resto.length + (resto.length - resto.trimStart().length);
		const { texto, data, mascarado } = lerTexto(bruto, credenciaisNaLinha(linhas, indice).flatMap(([de, ate]) => {
			const a = Math.max(de - inicio, 0);
			const b = Math.min(ate - inicio, bruto.length);
			return b > a ? [[a, b]] : [];
		}));
		return {
			linha: indice,
			original: linha,
			linhaMascarada: linha.slice(0, inicio) + mascarado + linha.slice(inicio + bruto.length),
			texto,
			feita: partes[2] !== " ",
			data
		};
	}
	/** As linhas do texto, sem os finais de linha; `\r\n`, `\r` e `\n` contam igual. */
	const linhasDo = (texto) => texto.split(/\r\n|\r|\n/);
	/** As tarefas do texto Markdown, na ordem em que aparecem. */
	function tarefasDoTexto(texto) {
		if (!texto.includes("[")) return [];
		const linhas = linhasDo(texto);
		const deCodigo = linhasDeCodigo(linhas);
		return linhas.flatMap((_, i) => deCodigo[i] ? [] : tarefaDaLinha(linhas, i) ?? []);
	}
	const jaLidas = /* @__PURE__ */ new WeakMap();
	/** As tarefas da nota, com as linhas contadas no texto depois das propriedades (`Nota.texto`). */
	function tarefasDaNota(nota) {
		let tarefas = jaLidas.get(nota);
		if (!tarefas) {
			tarefas = tarefasDoTexto(nota.texto).map((tarefa) => ({
				...tarefa,
				caminho: nota.caminho,
				versao: nota.versao
			}));
			jaLidas.set(nota, tarefas);
		}
		return tarefas;
	}
	/** A tarefa atrasada, pela regra única: aberta, com a data antes de hoje. */
	const atrasada = ({ tarefa, data }, hoje) => !tarefa.feita && data !== null && data < hoje;
	/** A atrasada que pede ação agora: atrasada há até `JANELA_DOS_ATRASOS` dias. */
	const atrasadaNaJanela = (item, hoje) => atrasada(item, hoje) && diasEntre(item.data, hoje) <= 14;
	const LISTAS = /* @__PURE__ */ new WeakMap();
	/**
	* Todas as tarefas do vault que são do dono, abertas e feitas, na ordem das notas e do texto: sem as
	* dos templates e sem as das notas encerradas (menos as diárias).
	*/
	function tarefasDoVault(notas, configuracao = DIARIA_PADRAO) {
		const chave = chaveDaDiaria(configuracao);
		let porConfiguracao = LISTAS.get(notas);
		if (!porConfiguracao) LISTAS.set(notas, porConfiguracao = /* @__PURE__ */ new Map());
		let lista = porConfiguracao.get(chave);
		if (!lista) porConfiguracao.set(chave, lista = consolidar(notas, configuracao));
		return lista;
	}
	/**
	* A diária que o dono arquivou (pelo EON, que grava `status: arquivado`, ou à mão): sai das tarefas,
	* como as outras notas encerradas. A que só está na pasta de arquivo continua (decisão do dono, 18/10).
	*/
	const arquivadaPeloStatus = (nota) => nota.status?.normalizado === "arquivado";
	function consolidar(notas, configuracao) {
		const diarias = indexarDiarias(notas, configuracao);
		const lista = [];
		for (const nota of semOsTemplates(notas, configuracao)) {
			const diaria = diarias.dataDe(nota.caminho);
			if (diaria === null ? encerrada(nota) : arquivadaPeloStatus(nota)) continue;
			for (const tarefa of tarefasDaNota(nota)) lista.push({
				tarefa,
				nota,
				data: tarefa.data ?? diaria,
				diaria
			});
		}
		return lista;
	}
	//#endregion
	//#region src/tarefas/agenda.ts
	/**
	* Todos os prazos do vault (`prazo` ou `vencimento`), vencidos ou não, em ordem de data, sem os das
	* notas encerradas e os dos templates. A Atenção fica com os de antes de hoje.
	*/
	function prazosDasNotas(notas, diaria = DIARIA_PADRAO) {
		return semOsTemplates(notas, diaria).flatMap((nota) => {
			const data = encerrada(nota) ? null : prazoDaNota(nota);
			return data ? [{
				nota,
				data
			}] : [];
		}).sort((a, b) => a.data < b.data ? -1 : a.data > b.data ? 1 : emOrdemDeCaminho(a.nota.caminho, b.nota.caminho));
	}
	const tarefas = (n) => `${numero(n)} ${n === 1 ? "tarefa atrasada" : "tarefas atrasadas"}`;
	const porcento = (fracao) => Math.round(fracao * 100);
	function saudeDoProjeto({ status, prazo, comeco, tarefas: { feitas, total }, atrasadas, hoje }) {
		const feito = total > 0 ? porcento(feitas / total) : null;
		const corrido = comeco === null || prazo === null ? null : porcento(Math.min(1, Math.max(0, diasEntre(comeco, hoje) / Math.max(1, diasEntre(comeco, prazo)))));
		const saude = (estado, rotulo, motivo) => ({
			estado,
			rotulo,
			motivo,
			pedeAtencao: estado === "em-risco" || estado === "atrasado",
			feito,
			corrido,
			atrasadas
		});
		if (status?.normalizado === "concluído") return saude("concluido", "concluído", "projeto concluído");
		if (status?.normalizado !== "ativo") return status ? saude("pausado", status.original, `status: ${status.original}`) : saude("pausado", "sem status", "sem status definido");
		if (prazo === null) return atrasadas > 0 ? saude("em-risco", "em risco", tarefas(atrasadas)) : saude("sem-prazo", "sem prazo", "sem prazo definido");
		if (prazo < hoje) return saude("atrasado", "atrasado", `prazo vencido há ${numero(diasEntre(prazo, hoje))} d`);
		const andamento = andamentoDoProjeto({
			feito,
			corrido
		});
		if (atrasDoRitmo(feito, corrido)) return saude("em-risco", "em risco", [andamento, ...atrasadas > 0 ? [tarefas(atrasadas)] : []].join(" · "));
		if (atrasadas > 0) return saude("em-risco", "em risco", tarefas(atrasadas));
		if (feito === null) return saude("sem-tarefas", "sem tarefas", ["nenhuma tarefa nas notas do projeto", ...corrido === null ? [] : [`${corrido}% do prazo corrido`]].join(" · "));
		return saude("no-ritmo", "no ritmo", andamento);
	}
	/** O andamento escrito, "75% feito · 81% do prazo corrido" (sem o corrido, só o feito); `null` sem tarefas. */
	function andamentoDoProjeto({ feito, corrido }) {
		if (feito === null) return null;
		return corrido === null ? `${feito}% feito` : `${feito}% feito · ${corrido}% do prazo corrido`;
	}
	/** O andamento 20 pontos ou mais atrás do tempo corrido. */
	const atrasDoRitmo = (feito, corrido) => feito !== null && corrido !== null && feito - corrido <= -20;
	/** O começo do projeto: o `inicio`; sem ele, o `created`; `null` sem nenhum que o EON entenda. */
	const comecoDoProjeto = (nota) => dataDaPropriedade(propriedade(nota.propriedades, CHAVES.inicio)) ?? dataDaPropriedade(propriedade(nota.propriedades, CHAVES.created));
	//#endregion
	//#region src/projetos/projetos.ts
	const GRUPOS = [
		{
			contexto: "profissional",
			nome: "Profissional"
		},
		{
			contexto: "pessoal",
			nome: "Pessoal"
		},
		{
			contexto: null,
			nome: "Sem contexto"
		}
	];
	const ehProjeto = (nota) => nota.tipo === "projeto";
	const ehAtividade = (nota) => nota.tipo === "atividade";
	const concluido = (nota) => nota.status?.normalizado === "concluído" && !naPastaDeArquivo(nota.caminho);
	/**
	* A pasta de cada projeto, pela regra do alto do arquivo: a homônima da pasta, ou a única nota de
	* projeto numa pasta da pasta de projetos. Os projetos encerrados também ficam com a pasta deles: as
	* notas de lá não passam para o projeto de cima.
	*/
	function pastasDosProjetos(projetos) {
		const naPasta = /* @__PURE__ */ new Map();
		for (const projeto of projetos) {
			const pasta = paraComparar(pastaDe(projeto.caminho));
			naPasta.set(pasta, (naPasta.get(pasta) ?? 0) + 1);
		}
		const pastas = /* @__PURE__ */ new Map();
		for (const projeto of projetos) {
			const pasta = pastaDe(projeto.caminho);
			if (!pasta) continue;
			const homonima = paraComparar(ultimaParte(pasta)) === paraComparar(projeto.nome);
			const partes = pasta.split("/");
			const unicaNaPastaDeProjetos = partes.length === 2 && ehPastaDeProjetos(partes[0]) && naPasta.get(paraComparar(pasta)) === 1;
			if (homonima || unicaNaPastaDeProjetos) pastas.set(paraComparar(pasta), projeto);
		}
		return pastas;
	}
	/** O projeto de uma nota: ela mesma, se é projeto; senão, o da pasta de projeto mais funda que a contém. */
	function projetoDaNota(caminho, projetos, pastas) {
		const proprio = projetos.get(caminho);
		if (proprio) return proprio;
		for (let pasta = pastaDe(caminho); pasta; pasta = pastaDe(pasta)) {
			const projeto = pastas.get(paraComparar(pasta));
			if (projeto) return projeto;
		}
		return null;
	}
	/** A ordem das tarefas do projeto: a nota do projeto primeiro, depois as outras pelo caminho, e a linha. */
	function emOrdemNoProjeto(projeto) {
		const daNota = (item) => item.nota.caminho === projeto.caminho ? 0 : 1;
		return (a, b) => daNota(a) - daNota(b) || emOrdemDeCaminho(a.nota.caminho, b.nota.caminho) || a.tarefa.linha - b.tarefa.linha;
	}
	/** A aberta de data mais próxima (a mais antiga); sem data nenhuma, a primeira aberta. As tarefas vêm em ordem. */
	function proximaTarefa(tarefas) {
		const abertas = tarefas.filter((item) => !item.tarefa.feita);
		let datada = null;
		for (const item of abertas) if (item.data !== null && (datada === null || item.data < datada.data)) datada = item;
		return datada ?? abertas[0] ?? null;
	}
	/**
	* A ordem dos projetos num grupo do bloco (e na Atenção): os atrasados primeiro (o mais antigo antes),
	* depois por prazo, e por nome no fim. Pela data do prazo, o atrasado já vem antes do que vence hoje ou
	* depois, e o sem prazo fica no fim.
	*/
	function emOrdemDePrazo(a, b) {
		const semPrazo = (p) => p.prazo === null ? 1 : 0;
		return semPrazo(a) - semPrazo(b) || (a.prazo !== null && b.prazo !== null ? a.prazo < b.prazo ? -1 : a.prazo > b.prazo ? 1 : 0 : 0) || ordemAlfabetica.compare(a.titulo, b.titulo) || emOrdemDeCaminho(a.caminho, b.caminho);
	}
	function projetosDoVault({ notas, conexoes, hoje, diaria = DIARIA_PADRAO, passaANota = () => true }) {
		const doDono = semOsTemplates(notas, diaria);
		const todos = doDono.filter(ehProjeto);
		const pastas = pastasDosProjetos(todos);
		const porCaminho = new Map(todos.map((projeto) => [projeto.caminho, projeto]));
		const tarefas = /* @__PURE__ */ new Map();
		const atrasadas = /* @__PURE__ */ new Map();
		const daNota = new Map(notas.map((nota) => [nota.caminho, nota]));
		const atrasada = (projeto, item) => {
			const doProjeto = atrasadas.get(projeto.caminho);
			if (doProjeto) doProjeto.add(item);
			else atrasadas.set(projeto.caminho, /* @__PURE__ */ new Set([item]));
		};
		for (const item of tarefasDoVault(notas, diaria)) {
			const projeto = projetoDaNota(item.nota.caminho, porCaminho, pastas);
			if (projeto) {
				const doProjeto = tarefas.get(projeto.caminho);
				if (doProjeto) doProjeto.push(item);
				else tarefas.set(projeto.caminho, [item]);
			}
			if (!atrasadaNaJanela(item, hoje)) continue;
			if (projeto) atrasada(projeto, item);
			if (!conexoes) continue;
			for (const citada of notasCitadasNaTarefa(item.tarefa.original, item.nota.caminho, conexoes, (caminho) => daNota.get(caminho))) {
				const doProjeto = projetoDaNota(citada.caminho, porCaminho, pastas);
				if (doProjeto) atrasada(doProjeto, item);
			}
		}
		const atividades = /* @__PURE__ */ new Map();
		for (const nota of doDono.filter(ehAtividade).sort((a, b) => emOrdemDeCaminho(a.caminho, b.caminho))) {
			const projeto = projetoDaNota(nota.caminho, porCaminho, pastas);
			if (!projeto) continue;
			const doProjeto = atividades.get(projeto.caminho);
			if (doProjeto) doProjeto.push(nota);
			else atividades.set(projeto.caminho, [nota]);
		}
		/** O responsável: a nota (ou a fantasma) para onde leva a conexão `responsavel` do projeto. */
		function responsavelDe(projeto) {
			for (const conexao of conexoes?.saidasDe(projeto.caminho) ?? []) {
				if (conexao.propriedade === null || comparavel(conexao.propriedade) !== "responsavel") continue;
				if (conexao.destino.tipo === "fantasma") return conexao.destino.nome;
				const destino = daNota.get(conexao.destino.caminho);
				if (destino) return destino.titulo;
			}
			return null;
		}
		const prazos = new Map(prazosDasNotas(notas, diaria).map(({ nota, data }) => [nota.caminho, data]));
		const { areas, areaDa } = conexoes ? areasDoVault(notas, conexoes) : {
			areas: [],
			areaDa: () => null
		};
		const nomeDaArea = new Map(areas.map((area) => [area.chave, area.nome]));
		function noBloco(projeto) {
			const daPasta = (tarefas.get(projeto.caminho) ?? []).sort(emOrdemNoProjeto(projeto));
			const prazo = prazos.get(projeto.caminho) ?? null;
			const area = areaDa(projeto.caminho);
			const feitas = daPasta.filter((item) => item.tarefa.feita).length;
			const atrasadasDoProjeto = [...atrasadas.get(projeto.caminho) ?? []].sort((a, b) => (a.data < b.data ? -1 : a.data > b.data ? 1 : 0) || emOrdemDeCaminho(a.nota.caminho, b.nota.caminho) || a.tarefa.linha - b.tarefa.linha);
			return {
				caminho: projeto.caminho,
				titulo: projeto.titulo,
				contexto: projeto.contexto?.valor ?? null,
				status: projeto.status,
				area: area === null ? null : nomeDaArea.get(area) ?? null,
				responsavel: responsavelDe(projeto),
				prazo,
				atraso: prazo !== null && prazo < hoje ? diasEntre(prazo, hoje) : null,
				tarefas: {
					feitas,
					total: daPasta.length
				},
				daPasta,
				proxima: proximaTarefa(daPasta),
				atrasadas: atrasadasDoProjeto,
				atividades: atividades.get(projeto.caminho) ?? [],
				saude: saudeDoProjeto({
					status: projeto.status,
					prazo,
					comeco: comecoDoProjeto(projeto),
					tarefas: {
						feitas,
						total: daPasta.length
					},
					atrasadas: atrasadasDoProjeto.length,
					hoje
				}),
				exemplo: projeto.exemplo
			};
		}
		let escondidos = 0;
		const passa = (projeto) => {
			const passou = passaANota(projeto.caminho);
			if (!passou) escondidos++;
			return passou;
		};
		const abertos = todos.filter((projeto) => !encerrada(projeto) && passa(projeto)).map((projeto) => ({
			projeto,
			noBloco: noBloco(projeto)
		}));
		const concluidos = todos.filter((projeto) => concluido(projeto) && passa(projeto)).map(noBloco).sort((a, b) => ordemAlfabetica.compare(a.titulo, b.titulo) || emOrdemDeCaminho(a.caminho, b.caminho));
		return {
			grupos: GRUPOS.map(({ contexto, nome }) => ({
				contexto,
				nome,
				projetos: abertos.filter(({ projeto }) => (projeto.contexto?.valor ?? null) === contexto).map((aberto) => aberto.noBloco).sort(emOrdemDePrazo)
			})).filter((grupo) => grupo.projetos.length > 0),
			concluidos,
			escondidos
		};
	}
	//#endregion
	//#region src/diarias/calendario.ts
	const NOMES_DOS_MESES = [
		"janeiro",
		"fevereiro",
		"março",
		"abril",
		"maio",
		"junho",
		"julho",
		"agosto",
		"setembro",
		"outubro",
		"novembro",
		"dezembro"
	];
	const diasNoMes = ({ ano, mes }) => new Date(Date.UTC(ano, mes, 0)).getUTCDate();
	const mesDe = (data) => {
		const [ano, mes] = data.split("-").map(Number);
		return {
			ano,
			mes
		};
	};
	/** O mês `n` meses depois (ou antes, com `n` negativo). */
	function somarMeses({ ano, mes }, n) {
		const total = ano * 12 + (mes - 1) + n;
		return {
			ano: Math.floor(total / 12),
			mes: total % 12 + 1
		};
	}
	/** O mesmo dia `n` meses depois (ou antes); se o mês é mais curto, o último dia dele. */
	function outroMes(data, n) {
		const destino = somarMeses(mesDe(data), n);
		const dia = Math.min(Number(data.slice(8, 10)), diasNoMes(destino));
		return `${destino.ano}-${doisDigitos(destino.mes)}-${doisDigitos(dia)}`;
	}
	//#endregion
	//#region src/edicao/gravacao-segura.ts
	const codificador$1 = new TextEncoder();
	const NAO_E_UTF8 = "Este arquivo não está em UTF-8 (ou não foi lido byte a byte): gravar daqui mudaria partes que você não editou. O EON o mostra só para leitura; edite-o no Obsidian ou num editor de texto.";
	const voltaIgual = (conteudo, versao) => !conteudo.includes("�") && codificador$1.encode(conteudo).length === versao.tamanho;
	const abertaDe = (caminho, conteudo, versao) => ({
		caminho,
		texto: paraOEditor(conteudo),
		versao,
		conteudo,
		bloqueio: voltaIgual(conteudo, versao) ? null : NAO_E_UTF8
	});
	/** A fila de cada arquivo, por fonte: a promessa da última operação pedida (some quando ela termina). */
	const filas = /* @__PURE__ */ new WeakMap();
	/** Roda `operacao` quando as operações pedidas antes no mesmo arquivo, pela mesma fonte, terminarem. */
	function naVez(fonte, caminho, operacao) {
		let doVault = filas.get(fonte);
		if (!doVault) filas.set(fonte, doVault = /* @__PURE__ */ new Map());
		const resultado = (doVault.get(caminho) ?? Promise.resolve()).then(operacao);
		const fim = resultado.then(() => {}, () => {});
		doVault.set(caminho, fim);
		fim.then(() => {
			if (doVault.get(caminho) === fim) doVault.delete(caminho);
		});
		return resultado;
	}
	/**
	* As versões que o EON gravou, por fonte e por caminho: a versão gravada → a que ela substituiu
	* (`null`: o arquivo não existia). Só as últimas de cada arquivo ficam lembradas.
	*/
	const gravadas = /* @__PURE__ */ new WeakMap();
	const LEMBRADAS = 64;
	const chaveDa = (versao) => `${versao.modificadoEm}:${versao.tamanho}`;
	function registrar(fonte, caminho, antes, depois) {
		let doVault = gravadas.get(fonte);
		if (!doVault) gravadas.set(fonte, doVault = /* @__PURE__ */ new Map());
		let doArquivo = doVault.get(caminho);
		if (!doArquivo) doVault.set(caminho, doArquivo = /* @__PURE__ */ new Map());
		doArquivo.delete(chaveDa(depois));
		doArquivo.set(chaveDa(depois), antes && chaveDa(antes));
		if (doArquivo.size > LEMBRADAS) doArquivo.delete(doArquivo.keys().next().value);
	}
	/**
	* O arquivo passou da versão `de` (`null`: não existia) à versão `para` só por gravações do próprio
	* EON, por esta fonte, nesta página — nenhuma mudança feita fora (Obsidian, sincronização, outra aba)
	* no meio. Mesma versão: nada mudou, então `true`. Arquivo que sumiu (`para` nulo): `false`.
	*/
	function mudouSoPeloEon(fonte, caminho, de, para) {
		if (para === null) return false;
		const alvo = de && chaveDa(de);
		const doArquivo = gravadas.get(fonte)?.get(caminho);
		let atual = chaveDa(para);
		for (let passos = 0; passos <= LEMBRADAS; passos++) {
			if (atual === alvo) return true;
			if (atual === null || !doArquivo?.has(atual)) return false;
			atual = doArquivo.get(atual);
		}
		return false;
	}
	/**
	* Ler, mudar e gravar um arquivo de uma vez: `usar` roda na vez do arquivo, depois das gravações
	* pedidas antes e antes das pedidas depois (marcar uma tarefa: ler a nota, trocar a caixa e gravar).
	* Dentro de `usar`, use só o `arquivo` recebido — as funções deste módulo para o mesmo caminho
	* esperariam a vez que `usar` está ocupando.
	*/
	function naVezDoArquivo(fonte, caminho, usar) {
		return naVez(fonte, caminho, () => usar({
			abrir: () => lerParaEditar(fonte, caminho),
			salvar: (aberta, editado) => {
				if (aberta.caminho !== caminho) throw new Error(`EON: ${aberta.caminho} não é ${caminho}`);
				return salvarSemFila(fonte, aberta, editado);
			},
			substituir: async (aberta, conteudo) => {
				if (aberta.caminho !== caminho) throw new Error(`EON: ${aberta.caminho} não é ${caminho}`);
				if (conteudo === aberta.conteudo) return { tipo: "sem-mudancas" };
				return gravarSeNaoMudou(fonte, aberta, conteudo, aberta.versao);
			},
			criar: async (conteudo) => {
				if (await fonte.consultar(caminho)) return null;
				const versao = await fonte.gravar(caminho, conteudo);
				registrar(fonte, caminho, null, versao);
				return abertaDe(caminho, conteudo, versao);
			},
			criarComBytes: async (bytes) => {
				if (await fonte.consultar(caminho)) return null;
				const versao = await fonte.criarComBytes(caminho, bytes);
				if (versao) registrar(fonte, caminho, null, versao);
				return versao;
			}
		}));
	}
	async function lerParaEditar(fonte, caminho) {
		const lido = await fonte.ler(caminho);
		return lido && abertaDe(caminho, lido.texto, lido.versao);
	}
	/** Lê a nota para editar, depois das gravações dela em curso; `null` se o arquivo não existe. */
	function abrirParaEditar(fonte, caminho) {
		return naVez(fonte, caminho, () => lerParaEditar(fonte, caminho));
	}
	/** A posição no conteúdo do arquivo que corresponde à posição `alvo` do texto do editor. */
	function posicaoNoConteudo(conteudo, alvo) {
		let posicao = bomDe(conteudo).length;
		for (let noEditor = 0; noEditor < alvo; noEditor++) posicao += conteudo[posicao] === "\r" && conteudo[posicao + 1] === "\n" ? 2 : 1;
		return posicao;
	}
	/**
	* O conteúdo do arquivo com a edição aplicada só onde o texto do editor difere do lido. O começo e o
	* fim em comum ficam como estão no arquivo — BOM, finais de linha e espaços —, e as linhas do trecho
	* novo usam o final de linha mais comum do arquivo.
	*/
	function aplicarEdicao(conteudo, editado) {
		const lido = paraOEditor(conteudo);
		if (lido === editado) return conteudo;
		const limite = Math.min(lido.length, editado.length);
		let inicio = 0;
		while (inicio < limite && lido[inicio] === editado[inicio]) inicio++;
		let fim = 0;
		while (fim < limite - inicio && lido[lido.length - 1 - fim] === editado[editado.length - 1 - fim]) fim++;
		const trecho = editado.slice(inicio, editado.length - fim).replace(/\n/g, finalDeLinhaMaisUsado(conteudo));
		const resultado = conteudo.slice(0, posicaoNoConteudo(conteudo, inicio)) + trecho + conteudo.slice(posicaoNoConteudo(conteudo, lido.length - fim));
		if (paraOEditor(resultado) === editado) return resultado;
		return bomDe(conteudo) + editado.replace(/\n/g, finalDeLinhaMaisUsado(conteudo));
	}
	const mudou = (lida, atual) => lida === null || atual === null ? lida !== atual : !mesmaVersao(lida, atual);
	/**
	* Grava `conteudo` (o arquivo inteiro) só se o disco ainda tem a versão esperada (`null`: o arquivo
	* não deve existir). Roda na vez do arquivo: entre a consulta e a gravação, nenhuma outra gravação
	* do EON no mesmo arquivo.
	*/
	async function gravarSeNaoMudou(fonte, aberta, conteudo, esperada) {
		if (aberta.bloqueio) throw new Error(aberta.bloqueio);
		const atual = await fonte.consultar(aberta.caminho);
		if (mudou(esperada, atual)) return {
			tipo: "conflito",
			noDisco: await lerParaEditar(fonte, aberta.caminho)
		};
		const versao = await fonte.gravar(aberta.caminho, conteudo);
		registrar(fonte, aberta.caminho, atual, versao);
		const salva = abertaDe(aberta.caminho, conteudo, versao);
		return {
			tipo: "salva",
			aberta: salva,
			nota: await notaDaAberta(fonte, salva)
		};
	}
	function salvarSemFila(fonte, aberta, editado) {
		if (paraOEditor(editado) === aberta.texto) return Promise.resolve({ tipo: "sem-mudancas" });
		return gravarSeNaoMudou(fonte, aberta, aplicarEdicao(aberta.conteudo, paraOEditor(editado)), aberta.versao);
	}
	/**
	* A nota aberta como a lista a mostra (por exemplo, a versão do disco que o dono escolheu num
	* conflito). As regras de contexto são relidas de `.eon/config.md`, como na abertura do vault.
	*/
	async function notaDaAberta(fonte, aberta) {
		const configuracao = await lerConfiguracaoDa(fonte);
		return interpretarNota(aberta.caminho, {
			texto: aberta.conteudo,
			versao: aberta.versao
		}, configuracao);
	}
	/** Grava o texto do editor, a menos que o arquivo tenha mudado desde a leitura (fora do EON ou por outra tela dele). */
	function salvarNota(fonte, aberta, editado) {
		if (paraOEditor(editado) === aberta.texto) return Promise.resolve({ tipo: "sem-mudancas" });
		return naVez(fonte, aberta.caminho, () => salvarSemFila(fonte, aberta, editado));
	}
	const CARACTERES_PROIBIDOS = /[\\/:*?"<>|#^[\]]/;
	const CONTROLE = /[\u0000-\u001f\u007f]/;
	const RESERVADO_NO_WINDOWS = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\.|$)/i;
	/**
	* O problema de um nome de arquivo ou de pasta, explicado ao dono; `null` se ele serve. A nota nova
	* e o renomear (renomear/renomear.ts) usam a mesma regra.
	*/
	function problemaNoNome(nome, oQue) {
		if (!nome) {
			if (oQue === "O título") return "Escreva um título para a nota.";
			return oQue === "O nome" ? "Escreva o nome novo da nota." : "O caminho da pasta tem uma barra sobrando.";
		}
		if (CARACTERES_PROIBIDOS.test(nome)) return `${oQue} não pode ter estes caracteres: \\ / : * ? " < > | # ^ [ ] — o Windows ou os links do Obsidian não os aceitam.`;
		if (CONTROLE.test(nome)) return `${oQue} não pode ter caracteres de controle: o Windows não os aceita.`;
		if (nome.startsWith(".")) return `${oQue} não pode começar com ponto: o Obsidian e o EON escondem nomes assim.`;
		if (nome.endsWith(".")) return `${oQue} não pode terminar com ponto: o Windows não aceita.`;
		if (RESERVADO_NO_WINDOWS.test(nome)) return `${oQue} não pode ser "${nome}": é um nome reservado do Windows.`;
		return null;
	}
	/** O título da nota nova como vai para o nome do arquivo: em NFC, sem os espaços das pontas e sem `.md`. */
	const tituloDaNotaNova = (titulo) => semMd(titulo.normalize("NFC").trim()).trim();
	/** O caminho da nota nova, ou o motivo de não haver um. */
	function caminhoDaNotaNova(pedido) {
		const titulo = tituloDaNotaNova(pedido.titulo);
		const pastas = pedido.pasta.normalize("NFC").trim().replace(/^\/+|\/+$/g, "");
		const partes = pastas ? pastas.split("/").map((parte) => parte.trim()) : [];
		const problema = problemaNoNome(titulo, "O título") ?? partes.map((parte) => problemaNoNome(parte, "Cada pasta do caminho")).find((p) => p !== null);
		if (problema) return { problema };
		return {
			titulo,
			caminho: [...partes, `${titulo}.md`].join("/")
		};
	}
	/** O conteúdo de uma nota nova: as chaves dos templates do dono mais `contexto` (PLANO §2.2, ADR-0004). */
	function conteudoDaNotaNova(titulo, contexto, agora) {
		const hoje = dataIso(agora);
		return [
			"---",
			"tipo: nota",
			contexto ? `contexto: ${contexto}` : "contexto:",
			"status: rascunho",
			"tags: []",
			"link: []",
			`created: ${hoje}`,
			`updated: ${hoje}`,
			"aliases: []",
			"---",
			`# ${titulo}`,
			""
		].join("\n");
	}
	/**
	* O nome que já está no disco escrito em outra forma Unicode — o NFD que o macOS grava ("e" seguido
	* do acento), que o Obsidian mostra igual ao NFC do EON. `arquivo`: a nota que já existe com o mesmo
	* nome; `pasta`: a pasta do caminho, como está escrita no disco. Só lista as pastas do caminho, e só
	* quando o caminho tem letras que se escrevem de duas formas.
	*/
	async function mesmoNomeNoDisco(fonte, caminho) {
		if (caminho.normalize("NFD") === caminho) return {
			arquivo: null,
			pasta: null
		};
		const pasta = pastaDe(caminho);
		const noCaminho = (outra) => pasta === outra || pasta.startsWith(`${outra}/`);
		const arquivos = await fonte.listar({ pularPasta: (outra) => !noCaminho(outra.normalize("NFC")) });
		let pastaNoDisco = null;
		for (const arquivo of arquivos) {
			if (arquivo.caminho.normalize("NFC") === caminho) return {
				arquivo: arquivo.caminho,
				pasta: null
			};
			if (pastaDe(arquivo.caminho).normalize("NFC") === pasta) pastaNoDisco = pastaDe(arquivo.caminho);
		}
		return {
			arquivo: null,
			pasta: pastaNoDisco
		};
	}
	/**
	* Cria uma nota nova; nunca grava por cima de um arquivo que já existe — nem do mesmo nome escrito
	* em outra forma Unicode (comparado em NFC). Na pasta que o disco tem em outra forma, cria nela.
	*/
	async function criarNota(fonte, pedido) {
		const nome = caminhoDaNotaNova(pedido);
		if ("problema" in nome) return {
			tipo: "nome-invalido",
			mensagem: nome.problema
		};
		const { titulo } = nome;
		const noDisco = await mesmoNomeNoDisco(fonte, nome.caminho);
		if (noDisco.arquivo) return {
			tipo: "ja-existe",
			caminho: noDisco.arquivo
		};
		const caminho = noDisco.pasta ? `${noDisco.pasta}/${ultimaParte(nome.caminho)}` : nome.caminho;
		return naVez(fonte, caminho, async () => {
			if (await fonte.consultar(caminho)) return {
				tipo: "ja-existe",
				caminho
			};
			const configuracao = await lerConfiguracaoDa(fonte);
			const contexto = pedido.contexto ?? contextoPelaPasta(caminho, configuracao);
			const conteudo = pedido.conteudo ?? conteudoDaNotaNova(titulo, contexto, pedido.agora);
			const versao = await fonte.gravar(caminho, conteudo);
			registrar(fonte, caminho, null, versao);
			return {
				tipo: "criada",
				aberta: abertaDe(caminho, conteudo, versao),
				nota: interpretarNota(caminho, {
					texto: conteudo,
					versao
				}, configuracao)
			};
		});
	}
	//#endregion
	//#region src/diarias/criar-diaria.ts
	/**
	* A diária sem template: o tipo, as datas e as seções da diária do dono. O tipo é o valor do
	* vocabulário, `diaria`, sem acento como `camera` e `noticia` (decisão do dono, ticket 14 da Fase 3);
	* o `daily` do template do Obsidian continua sendo lido, e o normalizar o propõe trocar.
	*/
	const semModelo = (data) => `---\ntipo: diaria\ncreated: ${data}\nupdated: ${data}\n---\n# Task\n\n\n# References\n`;
	/**
	* O texto da diária da data, feito do template pela regra dos templates (templates/templates.ts), ou
	* a diária mínima, sem template. `nome` é o nome do arquivo, sem `.md` (o `{{title}}`); `agora` dá a
	* hora do `{{time}}`.
	*/
	function conteudoDaDiaria(modelo, data, nome, agora) {
		if (modelo === null) return {
			tipo: "pronto",
			texto: semModelo(data)
		};
		return preencherTemplate(modelo, {
			titulo: nome,
			data,
			agora
		});
	}
	/** O padrão usado: a pasta é a do Inbox (a da chave `pastas`, se o dono a trocou). */
	const padraoUsado = (pasta) => `Sem "diaria" em ${CAMINHO_DA_CONFIGURACAO}, o EON usou o padrão: pasta ${pasta || "raiz do vault"}, nome ${DIARIA_PADRAO.nome}, sem modelo. Para mudar, acrescente "diaria" (pasta, nome e modelo) ao ${CAMINHO_DA_CONFIGURACAO}.`;
	/**
	* As notas como estão no disco agora: as do vault da tela que não mudaram e, lidas de novo, as novas
	* e as alteradas desde a leitura (`relidas`); as apagadas ficam de fora. O vault da tela pode ainda
	* não ter visto o que o Obsidian ou a sincronização acabaram de gravar.
	*/
	async function notasNoDisco(fonte, notas) {
		const naTela = new Map(notas.map((nota) => [nota.caminho, nota]));
		const arquivos = (await listarArquivos(fonte)).filter((arquivo) => ehNota(arquivo.caminho));
		const mudaram = arquivos.filter((arquivo) => {
			const vista = naTela.get(arquivo.caminho);
			return !vista || !mesmaVersao(vista.versao, arquivo.versao);
		});
		const relidas = new Map((await lerNotas(fonte, mudaram, await lerConfiguracaoDa(fonte), () => {})).map((nota) => [nota.caminho, nota]));
		return {
			notas: arquivos.flatMap((arquivo) => relidas.get(arquivo.caminho) ?? naTela.get(arquivo.caminho) ?? []),
			relidas: new Set(relidas.keys())
		};
	}
	/**
	* Abre a diária da data, se o vault tem (`notas` é o vault na tela); senão, confere no disco — onde o
	* Obsidian pode tê-la criado há pouco, em qualquer pasta ou com o nome em outra forma Unicode — e só
	* então a cria pela fonte, a partir do template configurado. `agora` é o momento do pedido.
	*/
	async function abrirOuCriarDiaria(fonte, notas, configurada, data, agora) {
		const { configuracao } = configurada;
		const achada = indexarDiarias(notas, configuracao).de(data);
		if (achada) return {
			tipo: "existente",
			...achada,
			doDisco: false
		};
		const recusada = (motivo) => ({
			tipo: "recusada",
			motivo
		});
		if (!configurada.podeCriar) return recusada(configurada.avisos.join(" ") || "As preferências do vault ainda estão sendo lidas: tente de novo num instante.");
		const noDisco = await notasNoDisco(fonte, notas);
		const doDisco = indexarDiarias(noDisco.notas, configuracao).de(data);
		if (doDisco) return {
			tipo: "existente",
			...doDisco,
			doDisco: noDisco.relidas.has(doDisco.nota.caminho)
		};
		const nome = nomeDaDiaria(configuracao.nome, data);
		let modelo = null;
		if (configuracao.modelo !== null) {
			const caminho = configuracao.modelo;
			try {
				const lido = await fonte.ler(caminho);
				if (lido === null) return recusada(`O modelo da diária, "${caminho}", não existe no vault: nada foi criado. Confira "modelo" em "diaria" no ${CAMINHO_DA_CONFIGURACAO}.`);
				modelo = {
					caminho,
					texto: lido.texto
				};
			} catch {
				return recusada(`Não foi possível ler o modelo da diária, "${caminho}": nada foi criado.`);
			}
		}
		const conteudo = conteudoDaDiaria(modelo, data, nome, agora);
		if (conteudo.tipo === "recusado") return recusada(conteudo.motivo);
		const criada = await criarNota(fonte, {
			pasta: configuracao.pasta,
			titulo: nome,
			agora,
			conteudo: conteudo.texto
		});
		if (criada.tipo === "criada") return {
			tipo: "criada",
			nota: criada.nota,
			aviso: configurada.padrao ? padraoUsado(configuracao.pasta) : null
		};
		if (criada.tipo === "ja-existe") return recusada(`Já existe "${criada.caminho}", que o EON ainda não tinha lido: nada foi gravado por cima. Ele entra no vault na próxima conferência (ao voltar à janela).`);
		return recusada(criada.mensagem);
	}
	//#endregion
	//#region src/vault/fonte-de-arquivos.navegador.ts
	const SIMULTANEOS = 32;
	const versaoDo = (arquivo) => ({
		modificadoEm: arquivo.lastModified,
		tamanho: arquivo.size
	});
	const decodificador$1 = new TextDecoder("utf-8", { ignoreBOM: true });
	const textoDo = async (arquivo) => decodificador$1.decode(await arquivo.arrayBuffer());
	const nomeDoErro = (erro) => erro instanceof DOMException || erro instanceof Error ? erro.name : "";
	const naoExiste = (erro) => ["NotFoundError", "TypeMismatchError"].includes(nomeDoErro(erro));
	/** Roda `tarefa` para cada item, no máximo `limite` ao mesmo tempo. */
	async function emParalelo(itens, limite, tarefa) {
		let proximo = 0;
		const trabalhador = async () => {
			while (proximo < itens.length) await tarefa(itens[proximo++]);
		};
		await Promise.all(Array.from({ length: Math.min(limite, itens.length) }, trabalhador));
	}
	async function percorrer(pasta, prefixo, pularPasta) {
		const achados = [];
		const subpastas = [];
		for await (const entrada of pasta.values()) {
			const caminho = prefixo ? `${prefixo}/${entrada.name}` : entrada.name;
			if (entrada.kind === "file") achados.push({
				caminho,
				handle: entrada
			});
			else if (!pularPasta(caminho)) subpastas.push(percorrer(entrada, caminho, pularPasta));
		}
		return achados.concat(...await Promise.all(subpastas));
	}
	/** O arquivo pelo caminho relativo, descendo pasta a pasta; `null` se não existe. */
	async function acharArquivo(raiz, caminho) {
		const partes = caminho.split("/");
		const nome = partes.pop();
		try {
			let pasta = raiz;
			for (const parte of partes) pasta = await pasta.getDirectoryHandle(parte);
			return await pasta.getFileHandle(nome);
		} catch (erro) {
			if (naoExiste(erro)) return null;
			throw erro;
		}
	}
	/**
	* A pasta que contém o arquivo e o nome dele. Com `criar`, cria as pastas que faltam; sem, a pasta
	* é `null` quando alguma delas não existe.
	*/
	async function pastaDoArquivo(raiz, caminho, criar) {
		const partes = caminho.split("/");
		const nome = partes.pop();
		let pasta = raiz;
		try {
			for (const parte of partes) pasta = await pasta.getDirectoryHandle(parte, { create: criar });
		} catch (erro) {
			if (criar || !naoExiste(erro)) throw erro;
			pasta = null;
		}
		return {
			pasta,
			nome
		};
	}
	function fonteDaPasta(raiz) {
		const handles = /* @__PURE__ */ new Map();
		const listados = /* @__PURE__ */ new Map();
		return {
			async listar({ pularPasta }) {
				const achados = await percorrer(raiz, "", pularPasta);
				handles.clear();
				listados.clear();
				const arquivos = [];
				await emParalelo(achados, SIMULTANEOS, async ({ caminho, handle }) => {
					handles.set(caminho, handle);
					try {
						const arquivo = await handle.getFile();
						listados.set(caminho, arquivo);
						arquivos.push({
							caminho,
							versao: versaoDo(arquivo)
						});
					} catch (erro) {
						if (naoExiste(erro)) return;
						console.warn("EON: não foi possível consultar um arquivo do vault", erro);
						arquivos.push({
							caminho,
							versao: {
								modificadoEm: 0,
								tamanho: 0
							}
						});
					}
				});
				return arquivos;
			},
			async ler(caminho) {
				const listado = listados.get(caminho);
				if (listado) {
					listados.delete(caminho);
					try {
						return {
							texto: await textoDo(listado),
							versao: versaoDo(listado)
						};
					} catch {}
				}
				const handle = handles.get(caminho) ?? await acharArquivo(raiz, caminho);
				if (!handle) return null;
				try {
					const arquivo = await handle.getFile();
					return {
						texto: await textoDo(arquivo),
						versao: versaoDo(arquivo)
					};
				} catch (erro) {
					if (naoExiste(erro)) return null;
					throw erro;
				}
			},
			async lerBytes(caminho) {
				const handle = handles.get(caminho) ?? await acharArquivo(raiz, caminho);
				if (!handle) return null;
				try {
					return await handle.getFile();
				} catch (erro) {
					if (naoExiste(erro)) return null;
					throw erro;
				}
			},
			async consultar(caminho) {
				const handle = await acharArquivo(raiz, caminho);
				if (!handle) return null;
				try {
					return versaoDo(await handle.getFile());
				} catch (erro) {
					if (naoExiste(erro)) return null;
					throw erro;
				}
			},
			async gravar(caminho, texto) {
				const { pasta, nome } = await pastaDoArquivo(raiz, caminho, true);
				const handle = await pasta.getFileHandle(nome, { create: true });
				const escrita = await handle.createWritable();
				try {
					await escrita.write(texto);
					await escrita.close();
				} catch (erro) {
					await escrita.abort().catch(() => {});
					throw erro;
				}
				handles.set(caminho, handle);
				listados.delete(caminho);
				return versaoDo(await handle.getFile());
			},
			async criarComBytes(caminho, bytes) {
				if (await acharArquivo(raiz, caminho)) return null;
				const { pasta, nome } = await pastaDoArquivo(raiz, caminho, true);
				const handle = await pasta.getFileHandle(nome, { create: true });
				if ((await handle.getFile()).size > 0) return null;
				const escrita = await handle.createWritable();
				try {
					await escrita.write(bytes);
					await escrita.close();
				} catch (erro) {
					await escrita.abort().catch(() => {});
					throw erro;
				}
				handles.set(caminho, handle);
				listados.delete(caminho);
				return versaoDo(await handle.getFile());
			},
			async mover(de, para) {
				const origem = await acharArquivo(raiz, de);
				if (!origem) throw new DOMException(`Não existe: ${de}`, "NotFoundError");
				if (await acharArquivo(raiz, para)) throw new DOMException(`O destino já existe: ${para}`, "InvalidModificationError");
				const destino = await pastaDoArquivo(raiz, para, true);
				handles.delete(de);
				listados.delete(de);
				const movivel = origem;
				if (typeof movivel.move === "function") try {
					await movivel.move(destino.pasta, destino.nome);
					return;
				} catch (erro) {
					if (!await acharArquivo(raiz, de) || await acharArquivo(raiz, para)) throw erro;
					console.warn("EON: move() falhou; o arquivo será copiado e apagado", erro);
				}
				const escrita = await (await destino.pasta.getFileHandle(destino.nome, { create: true })).createWritable();
				try {
					await escrita.write(await origem.getFile());
					await escrita.close();
				} catch (erro) {
					await escrita.abort().catch(() => {});
					throw erro;
				}
				const daOrigem = await pastaDoArquivo(raiz, de, false);
				await daOrigem.pasta.removeEntry(daOrigem.nome);
			},
			async removerPastaVazia(caminho) {
				const { pasta: mae, nome } = await pastaDoArquivo(raiz, caminho, false);
				if (!mae) return false;
				try {
					const pasta = await mae.getDirectoryHandle(nome);
					for await (const _ of pasta.keys()) return false;
					await mae.removeEntry(nome);
					return true;
				} catch (erro) {
					if (naoExiste(erro) || nomeDoErro(erro) === "InvalidModificationError") return false;
					throw erro;
				}
			}
		};
	}
	//#endregion
	//#region src/comum/fonte-em-memoria.ts
	const DATA_PADRAO = Date.UTC(2026, 9, 16, 9, 0);
	const codificador = new TextEncoder();
	const decodificador = new TextDecoder("utf-8", { ignoreBOM: true });
	/** Caminhos das pastas que contêm o arquivo, da mais externa à mais interna. */
	function pastasDe(caminho) {
		const partes = caminho.split("/").slice(0, -1);
		return partes.map((_, i) => partes.slice(0, i + 1).join("/"));
	}
	function criarFonteEmMemoria(arquivos, opcoes = {}) {
		const comparavel = opcoes.semDiferencaDeMaiusculas ? (caminho) => caminho.toLowerCase() : (caminho) => caminho;
		const guardados = new Map(Object.entries(arquivos).map(([caminho, arquivo]) => {
			const { texto, modificadoEm = DATA_PADRAO } = typeof arquivo === "string" ? { texto: arquivo } : arquivo;
			const versao = {
				modificadoEm,
				tamanho: codificador.encode(texto).length
			};
			return [comparavel(caminho), {
				caminho,
				lido: {
					texto,
					versao
				},
				bytes: null
			}];
		}));
		const achar = (caminho) => guardados.get(comparavel(caminho));
		let relogio = DATA_PADRAO;
		for (const { lido } of guardados.values()) relogio = Math.max(relogio, lido.versao.modificadoEm);
		const pastas = /* @__PURE__ */ new Set();
		const criarPastas = (caminho) => pastasDe(caminho).forEach((pasta) => pastas.add(comparavel(pasta)));
		for (const { caminho } of guardados.values()) criarPastas(caminho);
		return {
			async listar({ pularPasta }) {
				return [...guardados.values()].filter(({ caminho }) => !pastasDe(caminho).some(pularPasta)).map(({ caminho, lido }) => ({
					caminho,
					versao: lido.versao
				}));
			},
			async ler(caminho) {
				return achar(caminho)?.lido ?? null;
			},
			async lerBytes(caminho) {
				const arquivo = achar(caminho);
				return arquivo ? new Blob([arquivo.bytes ?? arquivo.lido.texto]) : null;
			},
			async consultar(caminho) {
				return achar(caminho)?.lido.versao ?? null;
			},
			async gravar(caminho, texto) {
				const versao = {
					modificadoEm: relogio += 1e3,
					tamanho: codificador.encode(texto).length
				};
				criarPastas(caminho);
				guardados.set(comparavel(caminho), {
					caminho: achar(caminho)?.caminho ?? caminho,
					lido: {
						texto,
						versao
					},
					bytes: null
				});
				return versao;
			},
			async criarComBytes(caminho, bytes) {
				const conteudo = new Uint8Array(await bytes.arrayBuffer());
				if (achar(caminho)) return null;
				const versao = {
					modificadoEm: relogio += 1e3,
					tamanho: conteudo.length
				};
				criarPastas(caminho);
				guardados.set(comparavel(caminho), {
					caminho,
					lido: {
						texto: decodificador.decode(conteudo),
						versao
					},
					bytes: conteudo
				});
				return versao;
			},
			async mover(de, para) {
				const arquivo = achar(de);
				if (!arquivo) throw new Error(`Não existe: ${de}`);
				if (achar(para)) throw new Error(`O destino já existe: ${para}`);
				guardados.delete(comparavel(de));
				criarPastas(para);
				guardados.set(comparavel(para), {
					...arquivo,
					caminho: para
				});
			},
			async removerPastaVazia(caminho) {
				const pasta = comparavel(caminho);
				const dentro = (outro) => outro.startsWith(`${pasta}/`);
				if (!pastas.has(pasta) || [...guardados.keys(), ...pastas].some(dentro)) return false;
				pastas.delete(pasta);
				return true;
			}
		};
	}
	//#endregion
	//#region src/edicao/propriedades-no-disco.ts
	/**
	* Muda as propriedades da nota no disco, se ela ainda é a versão lida (ou só o EON a mudou desde
	* então). `alteracoes` recebe o texto do disco (sem BOM, com `\n`) e diz o que muda nele — as chaves
	* como estão escritas no arquivo saem dali.
	*/
	function mudarPropriedadesNoDisco(fonte, nota, alteracoes) {
		return naVezDoArquivo(fonte, nota.caminho, async (arquivo) => {
			const aberta = await arquivo.abrir();
			if (aberta === null) return {
				tipo: "conflito",
				noDisco: null
			};
			if (!mesmaVersao(aberta.versao, nota.versao) && !mudouSoPeloEon(fonte, nota.caminho, nota.versao, aberta.versao)) return {
				tipo: "conflito",
				noDisco: aberta
			};
			if (aberta.bloqueio) return {
				tipo: "recusada",
				motivo: aberta.bloqueio
			};
			const editado = editarPropriedades(aberta.texto, alteracoes(aberta.texto));
			if (editado.tipo === "recusado") return {
				tipo: "recusada",
				motivo: editado.motivo
			};
			const resultado = await arquivo.salvar(aberta, editado.texto);
			if (resultado.tipo === "salva") return {
				tipo: "gravada",
				nota: resultado.nota
			};
			if (resultado.tipo === "sem-mudancas") return resultado;
			return {
				tipo: "conflito",
				noDisco: resultado.noDisco
			};
		});
	}
	//#endregion
	//#region src/projetos/status-do-projeto.ts
	/** O que o menu de status do bloco oferece, nessa ordem. */
	const STATUS_DO_MENU = [
		"ideia",
		"ativo",
		"pausado",
		"concluído"
	];
	/** Troca o status do projeto no disco, se a nota ainda é a versão lida (ou só o EON a mudou desde então). */
	function trocarStatus(fonte, nota, status) {
		return mudarPropriedadesNoDisco(fonte, nota, () => [{
			campo: "status",
			valor: status
		}]);
	}
	//#endregion
	//#region src/preferencias/preferencias-do-vault.ts
	const CAMINHO_DAS_PREFERENCIAS = CAMINHO_DA_CONFIGURACAO;
	const NAO_LIDAS = {
		chaves: {},
		lidas: false,
		existe: false,
		aviso: null
	};
	const YAML_INVALIDO = `O YAML de ${CAMINHO_DAS_PREFERENCIAS} tem um erro: as preferências do vault foram ignoradas até a correção. Corrija-o num editor de texto.`;
	const ILEGIVEL = `Não foi possível ler ${CAMINHO_DAS_PREFERENCIAS}: as preferências do vault foram ignoradas desta vez.`;
	const CONFLITO = `${CAMINHO_DAS_PREFERENCIAS} mudou fora do EON desde a última leitura: nada foi gravado. O EON releu o arquivo; confira e tente de novo.`;
	/** O corpo do arquivo que o EON cria na primeira gravação, quando o vault ainda não tem preferências. */
	const CORPO_NOVO = [
		"# Preferências do EON",
		"",
		"Preferências que viajam com o vault. O EON lê este arquivo ao abrir o vault e grava aqui só as",
		"chaves que você muda pela tela, sem mexer no resto. Ele não é uma nota.",
		""
	].join("\n");
	function estadoDe(aberta) {
		if (aberta === null) return {
			chaves: {},
			lidas: true,
			existe: false,
			aviso: null
		};
		const { propriedades, problema } = lerMetadados(aberta.conteudo);
		if (problema === "yaml-invalido") return {
			chaves: {},
			lidas: true,
			existe: true,
			aviso: YAML_INVALIDO
		};
		return {
			chaves: propriedades,
			lidas: true,
			existe: true,
			aviso: null
		};
	}
	/**
	* As preferências do vault pela fonte dada. `aoMudar` recebe o estado novo a cada leitura e a cada
	* gravação. Nada é lido até o primeiro `conferir`. As operações rodam uma por vez, na ordem pedida.
	*/
	function criarPreferencias(fonte, aoMudar = () => {}) {
		let estado = NAO_LIDAS;
		/** A base da próxima gravação: o arquivo como foi lido ou gravado; `null` se ele não existe. */
		let aberta = null;
		/** A versão vista por último (`null`: sem arquivo; `undefined`: nada lido ainda). */
		let versao;
		let fila = Promise.resolve();
		function naVez(operacao) {
			const resultado = fila.then(operacao);
			fila = resultado.catch(() => {});
			return resultado;
		}
		function mudar(novo) {
			estado = novo;
			aoMudar(estado);
		}
		function usar(lida) {
			aberta = lida;
			versao = lida?.versao ?? null;
			mudar(estadoDe(lida));
		}
		async function reler() {
			try {
				usar(await abrirParaEditar(fonte, CAMINHO_DAS_PREFERENCIAS));
			} catch {
				aberta = null;
				versao = void 0;
				mudar({
					chaves: {},
					lidas: true,
					existe: false,
					aviso: ILEGIVEL
				});
			}
		}
		async function conferir() {
			const atual = await fonte.consultar(CAMINHO_DAS_PREFERENCIAS);
			if (versao !== void 0 && (versao === null || atual === null ? versao === atual : mesmaVersao(versao, atual))) return false;
			await reler();
			return true;
		}
		async function criar(alteracoes) {
			const editado = editarPropriedades(`---\n---\n${CORPO_NOVO}`, alteracoes);
			if (editado.tipo === "recusado") return {
				tipo: "recusada",
				motivo: editado.motivo
			};
			const criado = await naVezDoArquivo(fonte, CAMINHO_DAS_PREFERENCIAS, (arquivo) => arquivo.criar(editado.texto));
			if (criado === null) {
				await reler();
				return {
					tipo: "conflito",
					mensagem: CONFLITO
				};
			}
			usar(criado);
			return { tipo: "gravada" };
		}
		async function gravar(valores) {
			const alteracoes = Object.entries(valores).map(([chave, valor]) => ({
				chave,
				valor
			}));
			if (versao === void 0) await reler();
			const base = aberta;
			if (base === null) return criar(alteracoes);
			if (base.bloqueio) return {
				tipo: "recusada",
				motivo: base.bloqueio
			};
			if (estado.aviso === YAML_INVALIDO) return {
				tipo: "recusada",
				motivo: `${YAML_INVALIDO} Até lá, o EON não grava nele.`
			};
			const editado = editarPropriedades(base.conteudo, alteracoes);
			if (editado.tipo === "recusado") return {
				tipo: "recusada",
				motivo: editado.motivo
			};
			const salvo = await salvarNota(fonte, base, paraOEditor(editado.texto));
			if (salvo.tipo === "sem-mudancas") return { tipo: "gravada" };
			if (salvo.tipo === "conflito") {
				usar(salvo.noDisco);
				return {
					tipo: "conflito",
					mensagem: CONFLITO
				};
			}
			usar(salvo.aberta);
			return { tipo: "gravada" };
		}
		return {
			get estado() {
				return estado;
			},
			conferir: () => naVez(conferir),
			gravar: (chave, valor) => naVez(() => gravar({ [chave]: valor })),
			gravarVarias: (valores) => naVez(() => gravar(valores))
		};
	}
	//#endregion
	exports.NOMES_DOS_MESES = NOMES_DOS_MESES;
	exports.STATUS_DO_MENU = STATUS_DO_MENU;
	exports.abrirOuCriarDiaria = abrirOuCriarDiaria;
	exports.atrasada = atrasada;
	exports.conteudoDaDiaria = conteudoDaDiaria;
	exports.criarFonteEmMemoria = criarFonteEmMemoria;
	exports.criarPreferencias = criarPreferencias;
	exports.dataMarcada = dataMarcada;
	exports.dataValida = dataValida;
	exports.dentroDaPasta = dentroDaPasta;
	exports.diaCurto = diaCurto;
	exports.diaDaSemana = diaDaSemana;
	exports.diariaDasPreferencias = diariaDasPreferencias;
	exports.ehALinhaGuardada = ehALinhaGuardada;
	exports.editarPropriedades = editarPropriedades;
	exports.encerrada = encerrada;
	exports.fonteDaPasta = fonteDaPasta;
	exports.horaMarcada = horaMarcada;
	exports.indexarDiarias = indexarDiarias;
	exports.interpretarNota = interpretarNota;
	exports.lerConfiguracao = lerConfiguracao;
	exports.lerConfiguracaoDaDiaria = lerConfiguracaoDaDiaria;
	exports.lerMetadados = lerMetadados;
	exports.mesmaVersao = mesmaVersao;
	exports.mudarPropriedadesNoDisco = mudarPropriedadesNoDisco;
	exports.naVezDoArquivo = naVezDoArquivo;
	exports.nomeDaDiaria = nomeDaDiaria;
	exports.notaDaAberta = notaDaAberta;
	exports.outroMes = outroMes;
	exports.paraComparar = paraComparar;
	exports.prazoDaNota = prazoDaNota;
	exports.projetosDoVault = projetosDoVault;
	exports.resolverConexoes = resolverConexoes;
	exports.semOsTemplates = semOsTemplates;
	exports.separar = separar;
	exports.somarDias = somarDias;
	exports.tarefasDoVault = tarefasDoVault;
	exports.trocarStatus = trocarStatus;
	return exports;
})({});
